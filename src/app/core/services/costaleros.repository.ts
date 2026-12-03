import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { MockDataService } from './mock-data.service';
import { Persona, PersonasService } from './personas.service';
import { PasosRepository } from './pasos.repository';
import { RelevosService } from './relevos.service';
import { Costalero } from '../models';
import { aCostalero, aPersona, FilaCostaleroDb, FilaPersonaDb } from './costaleros.mapeo';

/**
 * Personas, costaleros y parejas de duplicados descartadas en Supabase (fase 3 de la conexión con la base de datos).
 * Igual que con los pasos y los ensayos: las pantallas leen de la caché en memoria (`PersonasService.personas` y
 * `MockDataService.costaleros`, que llena `PasosRepository.asegurarCargado()`), y cada operación escribe primero
 * en Supabase y solo si sale bien actualiza la caché.
 *
 * Al fusionar, la asistencia del registro sobrante pasa al que se queda; sus puestos de los relevos se borran solos
 * con él (en cascada).
 */

/** Datos de una persona nueva */
export interface DatosPersona {
  nombre: string;
  apellidos: string;
  telefono: string;
  alias?: string;
  pasos_externos?: number;
}

/** Datos del registro de un costalero en un paso */
export interface DatosRegistroCostalero {
  trabajadera_id: string;
  calzo_cm: number;
  es_aspirante: boolean;
}

export interface CambiosCostalero extends DatosRegistroCostalero {
  activo: boolean;
  notas: string;
}

@Injectable({ providedIn: 'root' })
export class CostalerosRepository {
  private auth = inject(AuthService);
  private mock = inject(MockDataService);
  private personas = inject(PersonasService);
  private pasos = inject(PasosRepository);
  private relevos = inject(RelevosService);

  /**
   * Añade un costalero a un paso con la función `anadir_costalero` de la base de datos, en una sola operación.
   * `origen` es una persona que ya existe (`personaId`) o los datos de una nueva (`nueva`). La persona queda siempre
   * en el catálogo del DUEÑO del paso (si lo añade un auxiliar, se usa la ficha del dueño o se copia allí), y si ya
   * existía la misma (mismo nombre, apellidos y teléfono) se reutiliza en vez de duplicarla.
   * Si la persona ya está en el paso, la base de datos lo rechaza con el código 23505.
   */
  async crearCostalero(
    origen: { personaId: string } | { nueva: DatosPersona },
    pasoId: string,
    datos: DatosRegistroCostalero,
  ): Promise<Costalero> {
    const sb = this.auth.supabase;
    const nueva = 'nueva' in origen ? origen.nueva : undefined;

    const { data, error } = await sb.rpc('anadir_costalero', {
      p_paso: pasoId,
      p_persona: 'personaId' in origen ? origen.personaId : null,
      p_nombre: nueva?.nombre ?? null,
      p_apellidos: nueva?.apellidos ?? null,
      p_telefono: nueva?.telefono ?? null,
      p_alias: nueva?.alias ?? null,
      p_trabajadera: datos.trabajadera_id,
      p_calzo: datos.calzo_cm,
      p_aspirante: datos.es_aspirante,
    });
    if (error) throw error;
    const fila = (data as { o_costalero: string; o_persona: string }[])[0];

    // Se leen las filas guardadas para tener sus datos definitivos en la memoria
    const [c, p] = await Promise.all([
      sb.from('costaleros').select('*').eq('id', fila.o_costalero).single(),
      sb.from('personas').select('*').eq('id', fila.o_persona).single(),
    ]);
    if (c.error) throw c.error;
    if (p.error) throw p.error;

    let persona = this.personas.buscarPorId(fila.o_persona);
    if (!persona) {
      persona = aPersona(p.data as FilaPersonaDb);
      this.personas.anadir(persona);
    }
    const costalero = aCostalero(c.data as FilaCostaleroDb, persona);
    this.mock.costaleros.push(costalero);
    return costalero;
  }

  /**
   * Busca personas para añadir a un paso (la usa un auxiliar): las de su catálogo y las del catálogo del dueño del
   * paso, sin repetir. De las del dueño que no están en este paso no se ve el teléfono (llega vacío).
   */
  async buscarPersonas(pasoId: string, texto: string): Promise<Persona[]> {
    const { data, error } = await this.auth.supabase.rpc('buscar_personas', { p_paso: pasoId, p_texto: texto });
    if (error) throw error;
    return (data as { persona_id: string; nombre: string; apellidos: string; alias: string | null; telefono: string | null }[])
      .map(f => ({
        id: f.persona_id,
        nombre: f.nombre,
        apellidos: f.apellidos,
        telefono: f.telefono ?? '',
        alias: f.alias ?? undefined,
      }));
  }

  /** Guarda los cambios del registro de un costalero en su paso (trabajadera, calzo, aspirante, baja y notas) */
  async guardarRegistro(id: string, c: CambiosCostalero): Promise<void> {
    const { data, error } = await this.auth.supabase.from('costaleros')
      .update({
        trabajadera_id: c.trabajadera_id,
        calzo_cm: c.calzo_cm,
        es_aspirante: c.es_aspirante,
        activo: c.activo,
        notas: c.notas || null,
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;

    const registro = this.mock.costaleros.find(x => x.id === id);
    if (registro) {
      const f = data as FilaCostaleroDb;
      registro.trabajadera_id = f.trabajadera_id;
      registro.calzo_cm = Number(f.calzo_cm);
      registro.es_aspirante = f.es_aspirante;
      registro.activo = f.activo;
      registro.notas = f.notas ?? undefined;
      registro.updated_at = f.udate;
    }
  }

  /** Guarda los datos personales (se reflejan en todos los pasos en los que esté la persona) */
  async actualizarPersona(id: string, datos: DatosPersona): Promise<void> {
    const { error } = await this.auth.supabase.from('personas')
      .update({
        nombre: datos.nombre,
        apellidos: datos.apellidos,
        telefono: datos.telefono,
        alias: datos.alias ?? null,
        pasos_externos: datos.pasos_externos ?? 0,
      })
      .eq('id', id);
    if (error) throw error;
    this.personas.actualizarPersona(id, { ...datos, alias: datos.alias });
  }

  /** «No son la misma persona»: se guarda la pareja para no volver a avisar */
  async descartarPareja(a: Persona, b: Persona): Promise<void> {
    const [persona_a, persona_b] = [a.id, b.id].sort(); // la tabla exige persona_a < persona_b
    const { error } = await this.auth.supabase.from('duplicados_descartados').insert({ persona_a, persona_b });
    if (error && error.code !== '23505') throw error; // 23505 = ya estaba guardada
    this.personas.descartarPareja(a, b);
  }

  /**
   * Fusiona dos fichas de la misma persona: se queda `idMantener` y todo lo de `idEliminar` pasa a ella.
   * Si estaban en el mismo paso, queda solo el registro de la persona correcta. Si algo falla a medias se vuelve
   * a leer todo de Supabase (la memoria vuelve a coincidir con lo guardado); repetir la fusión termina lo que faltara.
   * (`MockDataService.fusionarPersonas` hace lo mismo con la copia en memoria.)
   */
  async fusionar(idMantener: string, idEliminar: string): Promise<void> {
    const sb = this.auth.supabase;
    const mantener = this.personas.buscarPorId(idMantener);
    const eliminar = this.personas.buscarPorId(idEliminar);

    try {
      for (const c of this.mock.costaleros.filter(x => x.persona_id === idEliminar)) {
        const queSeQueda = this.mock.costaleros.find(x => x.persona_id === idMantener && x.paso_id === c.paso_id);
        if (queSeQueda) {
          // Su asistencia pasa al registro que se queda (salvo en los ensayos donde ese ya tiene la suya)
          const aMover = this.mock.asistencias
            .filter(a => a.costalero_id === c.id
              && !this.mock.asistencias.some(b => b.costalero_id === queSeQueda.id && b.ensayo_id === a.ensayo_id))
            .map(a => a.id);
          if (aMover.length > 0) {
            const mov = await sb.from('asistencias').update({ costalero_id: queSeQueda.id }).in('id', aMover);
            if (mov.error) throw mov.error;
          }
          const del = await sb.from('costaleros').delete().eq('id', c.id); // el resto de sus asistencias y puestos se borran con él
          if (del.error) throw del.error;
        } else {
          const upd = await sb.from('costaleros').update({ persona_id: idMantener }).eq('id', c.id);
          if (upd.error) throw upd.error;
        }
      }

      // Si la correcta no tiene alias y la otra sí, no se pierde
      if (mantener && eliminar && !mantener.alias && eliminar.alias) {
        const r = await sb.from('personas').update({ alias: eliminar.alias }).eq('id', idMantener);
        if (r.error) throw r.error;
      }

      const del = await sb.from('personas').delete().eq('id', idEliminar);
      if (del.error) throw del.error;

    } catch (e) {
      await this.pasos.recargar().catch(() => undefined);
      throw e;
    }

    this.mock.fusionarPersonas(idMantener, idEliminar);
    this.relevos.purgarHuerfanas(); // los puestos del registro borrado se borraron con él en la base de datos
  }

  /** Elimina una persona y todos sus registros de costalero de la base de datos y de la memoria */
  async eliminarPersona(personaId: string): Promise<void> {
    // 1. Borrar todos los registros de costalero de la persona
    const { error: errorCostaleros } = await this.auth.supabase
      .from('costaleros')
      .delete()
      .eq('persona_id', personaId);
    if (errorCostaleros) throw errorCostaleros;

    // 2. Borrar la persona
    const { error: errorPersona } = await this.auth.supabase
      .from('personas')
      .delete()
      .eq('id', personaId);
    if (errorPersona) {
      await this.pasos.recargar();
      throw errorPersona;
    }

    // 3. Actualizar la memoria
    // Eliminar los registros de costalero de esta persona
    this.mock.costaleros = this.mock.costaleros.filter(c => c.persona_id !== personaId);

    // Eliminar las asistencias huérfanas (cuyos costaleros ya no existen en memoria)
    const costaleroIds = new Set(this.mock.costaleros.map(c => c.id));
    this.mock.asistencias = this.mock.asistencias.filter(a => costaleroIds.has(a.costalero_id));

    // Limpiar puestos de relevos huérfanos
    this.relevos.purgarHuerfanas();

    // Eliminar la persona del catálogo
    this.personas.eliminar(personaId);
  }
}
