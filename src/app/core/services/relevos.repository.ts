import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { MockDataService } from './mock-data.service';
import { RelevosService } from './relevos.service';
import { AsignacionRelevo, Relevo } from '../models';

/**
 * Relevos y puestos en Supabase (fase 5 de la conexión con la base de datos).
 *
 * A diferencia del resto, aquí NO se espera a Supabase antes de cambiar la pantalla: colocar a un costalero,
 * intercambiarlo, sugerir los relevos de todo el paso o copiar el anterior son operaciones muy seguidas y a veces
 * cambian decenas de puestos de golpe. Por eso `RelevosService` sigue trabajando en memoria y, tras cada cambio,
 * este servicio espera 300 ms y guarda en Supabase solo la DIFERENCIA con lo último guardado (altas, cambios y
 * borrados). Si falla, `errorGuardado` se activa (el tablero avisa y ofrece reintentar) y los cambios siguen en
 * memoria hasta que se pueda guardar.
 */

/** Filas de las tablas tal y como llegan de Supabase */
export interface FilaRelevoDb {
  id: string; paso_id: string; orden: number; calle_inicio: string | null; calle_fin: string | null;
  marchas: string[] | null; idate: string; udate: string;
}
export interface FilaAsignacionDb {
  id: string; relevo_id: string; trabajadera_id: string; columna: number; costalero_id: string; nota: string | null;
}

export const aRelevo = (f: FilaRelevoDb): Relevo => ({
  id: f.id,
  paso_id: f.paso_id,
  orden: f.orden,
  calle_inicio: f.calle_inicio ?? undefined,
  calle_fin: f.calle_fin ?? undefined,
  marchas: f.marchas ?? [],
  created_at: f.idate,
  updated_at: f.udate,
});

export const aAsignacion = (f: FilaAsignacionDb): AsignacionRelevo => ({
  id: f.id,
  relevo_id: f.relevo_id,
  trabajadera_id: f.trabajadera_id,
  columna: f.columna,
  costalero_id: f.costalero_id,
  nota: f.nota ?? undefined,
});

/** Lo que se guarda de cada relevo y de cada puesto (y con lo que se compara para saber qué ha cambiado) */
const filaRelevo = (r: Relevo) => ({
  id: r.id,
  paso_id: r.paso_id,
  orden: r.orden,
  calle_inicio: r.calle_inicio || null,
  calle_fin: r.calle_fin || null,
  marchas: r.marchas ?? [],
});
const filaAsignacion = (a: AsignacionRelevo) => ({
  id: a.id,
  relevo_id: a.relevo_id,
  trabajadera_id: a.trabajadera_id,
  columna: a.columna,
  costalero_id: a.costalero_id,
  nota: a.nota || null,
});

const ESPERA_MS = 300;
const POR_LOTE = 200; // ids por cada borrado (para no alargar demasiado la dirección de la petición)

@Injectable({ providedIn: 'root' })
export class RelevosRepository {
  private auth = inject(AuthService);
  private mock = inject(MockDataService);
  private relevos = inject(RelevosService);

  /** true = hay cambios que no se han podido guardar (el tablero lo avisa) */
  readonly errorGuardado = signal(false);

  /** Lo último que se sabe que está en Supabase: id → fila en texto */
  private guardadoRelevos = new Map<string, string>();
  private guardadoAsignaciones = new Map<string, string>();
  /** Hasta que no se carga lo de Supabase no se guarda nada (así nunca se borra por error lo que no se ha leído) */
  private cargado = false;

  private temporizador?: ReturnType<typeof setTimeout>;
  private enCurso?: Promise<void>;
  private repetir = false;

  constructor() {
    this.relevos.cambios$.subscribe(() => this.programar());
  }

  /** Pone en memoria los relevos leídos de Supabase y los anota como «ya guardados» */
  cargarDatos(relevos: Relevo[], asignaciones: AsignacionRelevo[]) {
    this.relevos.cargarDatos(relevos, asignaciones);
    this.guardadoRelevos = new Map(relevos.map(r => [r.id, JSON.stringify(filaRelevo(r))]));
    this.guardadoAsignaciones = new Map(asignaciones.map(a => [a.id, JSON.stringify(filaAsignacion(a))]));
    this.cargado = true;
    this.errorGuardado.set(false);
  }

  /** Al cerrar sesión: se olvida todo y se cancela lo que estuviera esperando para guardarse */
  reiniciar() {
    clearTimeout(this.temporizador);
    this.cargado = false;
    this.guardadoRelevos.clear();
    this.guardadoAsignaciones.clear();
    this.errorGuardado.set(false);
  }

  /** Guarda ahora mismo lo que esté pendiente (por ejemplo, antes de cerrar sesión) y espera a que termine */
  async guardarYa(): Promise<void> {
    clearTimeout(this.temporizador);
    await this.guardar();
  }

  /** Vuelve a intentar guardar (botón «Reintentar» del aviso) */
  reintentar(): Promise<void> {
    return this.guardar();
  }

  private programar() {
    if (!this.cargado) return;
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => void this.guardar(), ESPERA_MS);
  }

  /** Guarda de una en una: si llegan cambios mientras se guarda, se vuelve a pasar al terminar */
  private guardar(): Promise<void> {
    if (this.enCurso) {
      this.repetir = true;
      return this.enCurso;
    }
    this.enCurso = (async () => {
      do {
        this.repetir = false;
        await this.ejecutar();
      } while (this.repetir);
    })().finally(() => { this.enCurso = undefined; });
    return this.enCurso;
  }

  private async ejecutar(): Promise<void> {
    if (!this.cargado) return;
    const sb = this.auth.supabase;

    // Lo que hay ahora en memoria. Se ignora lo que apunte a algo que ya no existe (llave foránea rota)
    const pasos = new Set(this.mock.pasos.map(p => p.id));
    const trabajaderas = new Set(this.mock.trabajaderas.map(t => t.id));
    const costaleros = new Set(this.mock.costaleros.map(c => c.id));
    const relevos = this.relevos.relevos.filter(r => pasos.has(r.paso_id)).map(filaRelevo);
    const idsRelevos = new Set(relevos.map(r => r.id));
    const asignaciones = this.relevos.asignaciones
      .filter(a => idsRelevos.has(a.relevo_id) && trabajaderas.has(a.trabajadera_id) && costaleros.has(a.costalero_id))
      .map(filaAsignacion);

    const ahoraRelevos = new Map(relevos.map(f => [f.id, JSON.stringify(f)]));
    const ahoraAsignaciones = new Map(asignaciones.map(f => [f.id, JSON.stringify(f)]));

    const borrarAsignaciones = [...this.guardadoAsignaciones.keys()].filter(id => !ahoraAsignaciones.has(id));
    const borrarRelevos = [...this.guardadoRelevos.keys()].filter(id => !ahoraRelevos.has(id));
    const subirRelevos = relevos.filter(f => this.guardadoRelevos.get(f.id) !== ahoraRelevos.get(f.id));
    const subirAsignaciones = asignaciones.filter(f => this.guardadoAsignaciones.get(f.id) !== ahoraAsignaciones.get(f.id));

    if (!borrarAsignaciones.length && !borrarRelevos.length && !subirRelevos.length && !subirAsignaciones.length) {
      this.errorGuardado.set(false);
      return;
    }

    try {
      // Primero lo que se quita (libera puestos y números), después lo nuevo y lo modificado
      await this.borrar('asignaciones_relevo', borrarAsignaciones);
      await this.borrar('relevos', borrarRelevos);
      if (subirRelevos.length) {
        const r = await sb.from('relevos').upsert(subirRelevos, { onConflict: 'id' });
        if (r.error) throw r.error;
      }
      if (subirAsignaciones.length) {
        const r = await sb.from('asignaciones_relevo').upsert(subirAsignaciones, { onConflict: 'id' });
        if (r.error) throw r.error;
      }
      this.guardadoRelevos = ahoraRelevos;
      this.guardadoAsignaciones = ahoraAsignaciones;
      this.errorGuardado.set(false);
    } catch {
      this.errorGuardado.set(true);
    }
  }

  private async borrar(tabla: 'relevos' | 'asignaciones_relevo', ids: string[]): Promise<void> {
    for (let i = 0; i < ids.length; i += POR_LOTE) {
      const { error } = await this.auth.supabase.from(tabla).delete().in('id', ids.slice(i, i + POR_LOTE));
      if (error) throw error;
    }
  }
}
