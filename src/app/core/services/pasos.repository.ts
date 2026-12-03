import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { MockDataService } from './mock-data.service';
import { PersonasService } from './personas.service';
import { RelevosService } from './relevos.service';
import { EquipoRepository } from './equipo.repository';
import { aEnsayo, FilaEnsayoDb } from './ensayos.repository';
import { aCostalero, aPersona, FilaCostaleroDb, FilaDescartadoDb, FilaPersonaDb } from './costaleros.mapeo';
import { aAsignacion, aRelevo, FilaAsignacionDb, FilaRelevoDb, RelevosRepository } from './relevos.repository';
import { aAsistencia, FilaAsistenciaDb } from './asistencias.repository';
import { Paso, Trabajadera } from '../models';
import { hoyLocal } from '../utils/fechas';

/**
 * Pasos y trabajaderas en Supabase (fase 1 de la conexión con la base de datos). También carga al entrar los
 * ensayos, las personas, los costaleros, los relevos y las asistencias (su escritura está en `EnsayosRepository`,
 * `CostalerosRepository`, `RelevosRepository` y `AsistenciasRepository`).
 *
 * Las pantallas leen los datos de forma síncrona desde `MockDataService`, que hace de caché en memoria:
 *  - `asegurarCargado()` la llena con lo que hay en Supabase al entrar (lo llama `authGuard`).
 *  - Cada operación escribe primero en Supabase y, solo si sale bien, actualiza la caché.
 *  - Al cerrar sesión se vacía la caché, para que otra cuenta no vea datos ajenos.
 */

export interface DatosPaso {
  nombre: string;
  descripcion?: string;
  num_trabajaderas: number;
  capacidad_trabajadera: number;
  color: string;
  fecha_procesion: string;
}

/** Fila de trabajadera tal y como se guarda: `id` ya es un uuid (también el de las nuevas) */
export interface FilaTrabajadera {
  id: string;
  numero: number;
  diferencia_altura_cm: number;
  nueva?: boolean;   // true = todavía no existe en Supabase
}

/** Costaleros que pasan de una trabajadera que se quita a otra */
export interface MovimientoCostaleros { desde: string; hasta: string; }

/** Filas de las tablas tal y como llegan de Supabase (los nulos pasan a «sin valor» en el modelo) */
interface FilaPasoDb {
  id: string; owner_id: string; nombre: string; descripcion: string | null;
  num_trabajaderas: number; capacidad_trabajadera: number; color: string | null;
  fecha_procesion: string | null; historico_manual: boolean; fecha_historico: string | null;
  idate: string; udate: string;
}
interface FilaTrabajaderaDb {
  id: string; paso_id: string; numero: number; diferencia_altura_cm: number | string;
  idate: string; udate: string;
}

const aPaso = (f: FilaPasoDb): Paso => ({
  id: f.id,
  owner_id: f.owner_id,
  nombre: f.nombre,
  descripcion: f.descripcion ?? undefined,
  num_trabajaderas: f.num_trabajaderas,
  capacidad_trabajadera: f.capacidad_trabajadera,
  color: f.color ?? undefined,
  fecha_procesion: f.fecha_procesion ?? undefined,
  historico_manual: f.historico_manual,
  fecha_historico: f.fecha_historico ?? undefined,
  created_at: f.idate,
  updated_at: f.udate,
});

const aTrabajadera = (f: FilaTrabajaderaDb): Trabajadera => ({
  id: f.id,
  paso_id: f.paso_id,
  numero: f.numero,
  diferencia_altura_cm: Number(f.diferencia_altura_cm),
  created_at: f.idate,
  updated_at: f.udate,
});

const columnasPaso = (d: DatosPaso) => ({
  nombre: d.nombre,
  descripcion: d.descripcion ?? null,
  num_trabajaderas: d.num_trabajaderas,
  capacidad_trabajadera: d.capacidad_trabajadera,
  color: d.color,
  fecha_procesion: d.fecha_procesion,
});

@Injectable({ providedIn: 'root' })
export class PasosRepository {
  private auth = inject(AuthService);
  private mock = inject(MockDataService);
  private personas = inject(PersonasService);
  private relevos = inject(RelevosService);
  private relevosRepo = inject(RelevosRepository);
  private equipo = inject(EquipoRepository);

  private cargado = false;
  private cargando?: Promise<void>;

  constructor() {
    // Solo se vacía la memoria aquí: dentro de este aviso no se debe llamar a Supabase
    this.auth.supabase.auth.onAuthStateChange(evento => {
      if (evento === 'SIGNED_OUT') this.vaciarMemoria();
    });
  }

  /** Carga los pasos y trabajaderas del usuario una sola vez por sesión */
  asegurarCargado(): Promise<void> {
    if (this.cargado) return Promise.resolve();
    this.cargando ??= this.cargar()
      .then(() => { this.cargado = true; })
      .finally(() => { this.cargando = undefined; });
    return this.cargando;
  }

  /** Cambia solo la diferencia de altura de una trabajadera (atajo desde la ficha del paso, sin pasar por «Editar paso») */
  async guardarDiferencia(trabajaderaId: string, cm: number): Promise<void> {
    const { data, error } = await this.auth.supabase.from('trabajaderas')
      .update({ diferencia_altura_cm: cm })
      .eq('id', trabajaderaId)
      .select()
      .single();
    if (error) throw error;
    const t = this.mock.trabajaderas.find(x => x.id === trabajaderaId);
    if (t) {
      const f = data as FilaTrabajaderaDb;
      t.diferencia_altura_cm = Number(f.diferencia_altura_cm);
      t.updated_at = f.udate;
    }
  }

  /** Guarda ya lo que esté pendiente de los relevos (antes de cerrar sesión) */
  guardarPendiente(): Promise<void> {
    return this.relevosRepo.guardarYa();
  }

  /** Vuelve a leer de Supabase (por ejemplo, tras un error a medias al guardar) */
  async recargar(): Promise<void> {
    await this.relevosRepo.guardarYa().catch(() => undefined); // lo de los relevos que estuviera a medias, antes de leer
    this.cargado = false;
    await this.asegurarCargado();
  }

  private async cargar(): Promise<void> {
    const sb = this.auth.supabase;
    const miId = (await this.auth.getSession())?.user.id ?? '';
    const [pasos, trabajaderas, ensayos, personas, costaleros, descartados, relevos, asignaciones, asistencias] = await Promise.all([
      sb.from('pasos').select('*').order('idate'),
      sb.from('trabajaderas').select('*').order('numero'),
      this.leerTodo<FilaEnsayoDb>('ensayos'),
      this.leerTodo<FilaPersonaDb>('personas'),
      this.leerTodo<FilaCostaleroDb>('costaleros'),
      this.leerTodo<FilaDescartadoDb>('duplicados_descartados'),
      this.leerTodo<FilaRelevoDb>('relevos'),
      this.leerTodo<FilaAsignacionDb>('asignaciones_relevo'),
      this.leerTodo<FilaAsistenciaDb>('asistencias'),
    ]);
    if (pasos.error) throw pasos.error;
    if (trabajaderas.error) throw trabajaderas.error;

    this.mock.miId = miId;
    this.mock.pasos = (pasos.data as FilaPasoDb[]).map(aPaso);
    this.mock.trabajaderas = (trabajaderas.data as FilaTrabajaderaDb[]).map(aTrabajadera);
    this.mock.ensayos = ensayos.map(aEnsayo);

    const listaPersonas = personas.map(aPersona);
    const porId = new Map(listaPersonas.map(p => [p.id, p]));
    this.personas.cargarDatos(listaPersonas, descartados.map(d => [d.persona_a, d.persona_b]), miId);
    this.mock.costaleros = costaleros.map(c => aCostalero(c, porId.get(c.persona_id)));
    this.mock.asistencias = asistencias.map(aAsistencia);

    this.relevosRepo.cargarDatos(relevos.map(aRelevo), asignaciones.map(aAsignacion));

    // Cargar permisos de auxiliar para los pasos donde no soy el dueño
    const pasosAuxiliar = this.mock.pasos.filter(p => p.owner_id !== miId);
    this.mock.permisosAuxiliar = new Map();
    await Promise.all(pasosAuxiliar.map(async p => {
      const permisos = await this.equipo.misPermisos(p.id);
      this.mock.permisosAuxiliar.set(p.id, permisos);
    }));

    // Comprobar si algún paso propio tiene auxiliares (una sola consulta de count)
    const pasosPropiosIds = this.mock.pasos.filter(p => p.owner_id === miId).map(p => p.id);
    if (pasosPropiosIds.length > 0) {
      const { count } = await this.auth.supabase
        .from('paso_miembros')
        .select('id', { count: 'exact', head: true })
        .in('paso_id', pasosPropiosIds);
      this.mock.tieneAuxiliares = (count ?? 0) > 0;
    } else {
      this.mock.tieneAuxiliares = false;
    }
  }

  /**
   * Lee todas las filas de una tabla. Supabase devuelve como máximo 1000 por petición (y sin avisar si hay más),
   * así que se pide de 1000 en 1000, ordenando por id (que no se repite) para no perder ni repetir ninguna.
   */
  private async leerTodo<T>(tabla: string): Promise<T[]> {
    const lote = 1000;
    const filas: T[] = [];
    for (let desde = 0; ; desde += lote) {
      const { data, error } = await this.auth.supabase.from(tabla).select('*').order('id').range(desde, desde + lote - 1);
      if (error) throw error;
      filas.push(...(data as T[]));
      if (data.length < lote) return filas;
    }
  }

  private vaciarMemoria(): void {
    this.mock.vaciar();
    this.personas.vaciar();
    this.relevosRepo.reiniciar();
    this.relevos.vaciarTodo();
    this.cargado = false;
  }

  /**
   * Crea un paso con sus trabajaderas. Si fallan las trabajaderas, borra el paso para no dejarlo a medias.
   * Devuelve el paso ya guardado (con su id definitivo).
   */
  async crearPaso(datos: DatosPaso, trabajaderas: Omit<FilaTrabajadera, 'id'>[]): Promise<Paso> {
    const sb = this.auth.supabase;

    const { data, error } = await sb.from('pasos').insert(columnasPaso(datos)).select().single();
    if (error) throw error;
    const paso = aPaso(data as FilaPasoDb);

    let filas: Trabajadera[] = [];
    if (trabajaderas.length > 0) {
      const res = await sb.from('trabajaderas')
        .insert(trabajaderas.map(t => ({ paso_id: paso.id, numero: t.numero, diferencia_altura_cm: t.diferencia_altura_cm })))
        .select();
      if (res.error) {
        await sb.from('pasos').delete().eq('id', paso.id);
        throw res.error;
      }
      filas = (res.data as FilaTrabajaderaDb[]).map(aTrabajadera);
    }

    this.mock.pasos.push(paso);
    this.mock.trabajaderas.push(...filas);
    return paso;
  }

  /**
   * Guarda los cambios de un paso y de sus trabajaderas.
   * Orden (los costaleros apuntan a su trabajadera, así que una trabajadera no se puede borrar con gente dentro):
   *  1. las nuevas se crean con un número provisional (para no chocar con el de las que se quitan);
   *  2. los costaleros pasan de las que se quitan a su destino;
   *  3. se borran las quitadas (liberan su número);
   *  4. se guardan todas las demás de una vez con su número definitivo: el número es único y al reordenar
   *     se intercambian a la vez.
   */
  async guardarPaso(
    pasoId: string,
    datos: DatosPaso,
    trabajaderas: FilaTrabajadera[],
    quitadas: string[],
    movimientos: MovimientoCostaleros[] = [],
  ): Promise<void> {
    const sb = this.auth.supabase;
    try {
      const nuevas = trabajaderas.filter(t => t.nueva);
      if (nuevas.length > 0) {
        const ins = await sb.from('trabajaderas').insert(nuevas.map((t, i) => ({
          id: t.id, paso_id: pasoId, numero: 1000 + i, diferencia_altura_cm: t.diferencia_altura_cm,
        })));
        if (ins.error) throw ins.error;
      }

      for (const m of movimientos) {
        const mov = await sb.from('costaleros').update({ trabajadera_id: m.hasta }).eq('trabajadera_id', m.desde);
        if (mov.error) throw mov.error;
      }

      if (quitadas.length > 0) {
        // Los puestos de los relevos que estaban en esas trabajaderas se quitan (la base de datos no deja borrarlas con puestos)
        const puestos = await sb.from('asignaciones_relevo').delete().in('trabajadera_id', quitadas);
        if (puestos.error) throw puestos.error;
        const del = await sb.from('trabajaderas').delete().in('id', quitadas);
        if (del.error) throw del.error;
      }

      let filas: Trabajadera[] = [];
      if (trabajaderas.length > 0) {
        const up = await sb.from('trabajaderas')
          .upsert(trabajaderas.map(t => ({
            id: t.id, paso_id: pasoId, numero: t.numero, diferencia_altura_cm: t.diferencia_altura_cm,
          })), { onConflict: 'id' })
          .select();
        if (up.error) throw up.error;
        filas = (up.data as FilaTrabajaderaDb[]).map(aTrabajadera);
      }

      // Un auxiliar solo puede cambiar el nº de trabajaderas y su capacidad (la base de datos lo exige)
      const pasoActual = this.mock.getPaso(pasoId);
      const cambios = pasoActual && !this.mock.esDueno(pasoActual)
        ? { num_trabajaderas: datos.num_trabajaderas, capacidad_trabajadera: datos.capacidad_trabajadera }
        : columnasPaso(datos);
      const upd = await sb.from('pasos').update(cambios).eq('id', pasoId).select().single();
      if (upd.error) throw upd.error;
      const guardado = aPaso(upd.data as FilaPasoDb);

      // Caché: el paso se actualiza en el mismo objeto (las pantallas lo tienen referenciado)
      const paso = this.mock.getPaso(pasoId);
      if (paso) Object.assign(paso, guardado);
      this.mock.trabajaderas = [...this.mock.trabajaderas.filter(t => t.paso_id !== pasoId), ...filas];
      this.relevos.asignaciones = this.relevos.asignaciones.filter(a => !quitadas.includes(a.trabajadera_id));
      const ahora = new Date().toISOString();
      for (const m of movimientos) {
        this.mock.costaleros
          .filter(c => c.trabajadera_id === m.desde)
          .forEach(c => { c.trabajadera_id = m.hasta; c.updated_at = ahora; });
      }
    } catch (e) {
      await this.recargar().catch(() => undefined); // volver a lo que de verdad hay guardado
      throw e;
    }
  }

  /**
   * Borra un paso (y, por cascada, sus trabajaderas y ensayos). Se usa para deshacer un paso recién creado
   * cuando falla algo después (por ejemplo, al guardar sus ensayos), para no dejarlo a medias.
   */
  async eliminarPaso(id: string): Promise<void> {
    const { error } = await this.auth.supabase.from('pasos').delete().eq('id', id);
    if (error) throw error;
    this.mock.pasos = this.mock.pasos.filter(p => p.id !== id);
    this.mock.trabajaderas = this.mock.trabajaderas.filter(t => t.paso_id !== id);
    this.mock.ensayos = this.mock.ensayos.filter(e => e.paso_id !== id);
    this.mock.costaleros = this.mock.costaleros.filter(c => c.paso_id !== id);
  }

  /** Pasa un paso a histórico a mano */
  async archivarPaso(id: string): Promise<void> {
    const { error } = await this.auth.supabase.from('pasos')
      .update({ historico_manual: true, fecha_historico: hoyLocal() }).eq('id', id);
    if (error) throw error;
    this.mock.archivarPaso(id);
  }

  /** Deshace «pasar a histórico» (solo si todavía no ha pasado su fecha de procesión) */
  async reabrirPaso(id: string): Promise<void> {
    const { error } = await this.auth.supabase.from('pasos')
      .update({ historico_manual: false, fecha_historico: null }).eq('id', id);
    if (error) throw error;
    this.mock.reabrirPaso(id);
  }
}

/** Texto para mostrar al usuario cuando algo no se pudo guardar */
export const MENSAJE_ERROR_GUARDAR = 'No se pudo guardar. Comprueba la conexión e inténtalo de nuevo.';
