import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { MockDataService } from './mock-data.service';
import { Ensayo, TipoEvento } from '../models';

/**
 * Ensayos en Supabase (fase 2 de la conexión con la base de datos).
 * Igual que con los pasos: las pantallas leen de la caché en memoria (`MockDataService.ensayos`, que llena
 * `PasosRepository.asegurarCargado()`), y cada operación escribe primero en Supabase y solo si sale bien
 * actualiza la caché. Las asistencias (pase de lista) siguen solo en memoria hasta su fase.
 */

/** Fila de la tabla `ensayos` tal y como llega de Supabase */
export interface FilaEnsayoDb {
  id: string; paso_id: string; fecha: string | null; descripcion: string | null; lugar: string | null;
  tipo: TipoEvento; notas: string | null; cancelado: boolean; motivo_cancelacion: string | null; idate: string; udate: string;
}

export const aEnsayo = (f: FilaEnsayoDb): Ensayo => ({
  id: f.id,
  paso_id: f.paso_id,
  fecha: f.fecha ?? '',                       // sin fecha = '' (ensayo copiado de otro paso)
  descripcion: f.descripcion ?? undefined,
  lugar: f.lugar ?? undefined,
  tipo: f.tipo,
  notas: f.notas ?? undefined,
  cancelado: f.cancelado,
  motivo_cancelacion: f.motivo_cancelacion ?? undefined,
  created_at: f.idate,
  updated_at: f.udate,
});

/** Lo que se puede rellenar al crear un ensayo */
export interface DatosEnsayo {
  fecha: string;          // '' = pendiente de poner
  tipo?: TipoEvento;      // vacío = 'ensayo'
  descripcion?: string;
  lugar?: string;
  notas?: string;
}

/** Cambios al editar un ensayo */
export interface CambiosEnsayo extends DatosEnsayo {
  cancelado: boolean;
  motivo_cancelacion?: string;
}

@Injectable({ providedIn: 'root' })
export class EnsayosRepository {
  private auth = inject(AuthService);
  private mock = inject(MockDataService);

  /** Crea varios ensayos de un paso de una sola vez (todos o ninguno). Devuelve los ensayos ya guardados. */
  async crearVarios(pasoId: string, ensayos: DatosEnsayo[]): Promise<Ensayo[]> {
    if (ensayos.length === 0) return [];
    const { data, error } = await this.auth.supabase.from('ensayos')
      .insert(ensayos.map(e => ({
        paso_id: pasoId,
        fecha: e.fecha || null,
        tipo: e.tipo ?? 'ensayo',
        descripcion: e.descripcion ?? null,
        lugar: e.lugar ?? null,
        notas: e.notas ?? null,
      })))
      .select();
    if (error) throw error;
    const guardados = (data as FilaEnsayoDb[]).map(aEnsayo);
    this.mock.ensayos.push(...guardados);
    return guardados;
  }

  async crear(pasoId: string, datos: DatosEnsayo): Promise<Ensayo> {
    return (await this.crearVarios(pasoId, [datos]))[0];
  }

  /** Guarda los cambios de un ensayo y actualiza el mismo objeto que ven las pantallas */
  async guardar(id: string, c: CambiosEnsayo): Promise<void> {
    const { data, error } = await this.auth.supabase.from('ensayos')
      .update({
        fecha: c.fecha || null,
        tipo: c.tipo ?? 'ensayo',
        descripcion: c.descripcion ?? null,
        lugar: c.lugar ?? null,
        notas: c.notas ?? null,
        cancelado: c.cancelado,
        motivo_cancelacion: c.cancelado ? (c.motivo_cancelacion ?? null) : null,
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    const ensayo = this.mock.getEnsayo(id);
    if (ensayo) Object.assign(ensayo, aEnsayo(data as FilaEnsayoDb));
  }

  async eliminar(id: string): Promise<void> {
    const { error } = await this.auth.supabase.from('ensayos').delete().eq('id', id);
    if (error) throw error;
    this.mock.eliminarEnsayo(id);
  }
}
