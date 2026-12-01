import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { MockDataService } from './mock-data.service';
import { Asistencia, EstadoAsistencia } from '../models';

/**
 * Asistencia al pase de lista en Supabase (fase 4 de la conexión con la base de datos).
 * Igual que con los pasos o los costaleros: las pantallas leen de la caché en memoria (`MockDataService.asistencias`,
 * que llena `PasosRepository.asegurarCargado()`) y al pulsar «Guardar asistencia» se escribe primero en Supabase y,
 * solo si sale bien, se actualiza la caché.
 *
 * Si no hay fila para un costalero en un ensayo, está «sin marcar».
 */

/** Fila de la tabla `asistencias` tal y como llega de Supabase */
export interface FilaAsistenciaDb {
  id: string; ensayo_id: string; costalero_id: string; estado: EstadoAsistencia; notas: string | null; idate: string;
}

export const aAsistencia = (f: FilaAsistenciaDb): Asistencia => ({
  id: f.id,
  ensayo_id: f.ensayo_id,
  costalero_id: f.costalero_id,
  estado: f.estado,
  notas: f.notas ?? '',
  created_at: f.idate,
});

/** Un costalero marcado en el pase de lista */
export interface Marca {
  costaleroId: string;
  estado: EstadoAsistencia;
  notas: string;
}

@Injectable({ providedIn: 'root' })
export class AsistenciasRepository {
  private auth = inject(AuthService);
  private mock = inject(MockDataService);

  /**
   * Guarda la lista de un ensayo: crea o actualiza las marcas (`marcadas`) y borra las de quienes han quedado
   * «sin marcar» (`desmarcados`). Son dos peticiones; si la segunda falla se vuelve a leer la lista del ensayo y
   * basta con volver a guardar para terminar.
   */
  async guardarLista(ensayoId: string, marcadas: Marca[], desmarcados: string[]): Promise<void> {
    const sb = this.auth.supabase;

    // Solo hace falta borrar a quien tenía una marca guardada
    const conMarca = new Set(this.mock.asistencias.filter(a => a.ensayo_id === ensayoId).map(a => a.costalero_id));
    const borrar = desmarcados.filter(id => conMarca.has(id));

    try {
      if (borrar.length > 0) {
        const del = await sb.from('asistencias').delete().eq('ensayo_id', ensayoId).in('costalero_id', borrar);
        if (del.error) throw del.error;
      }

      let guardadas: Asistencia[] = [];
      if (marcadas.length > 0) {
        const up = await sb.from('asistencias')
          .upsert(
            marcadas.map(m => ({
              ensayo_id: ensayoId,
              costalero_id: m.costaleroId,
              estado: m.estado,
              // La nota solo tiene sentido si no está presente
              notas: m.estado === 'presente' ? null : (m.notas || null),
            })),
            { onConflict: 'ensayo_id,costalero_id' },
          )
          .select();
        if (up.error) throw up.error;
        guardadas = (up.data as FilaAsistenciaDb[]).map(aAsistencia);
      }

      // Caché: se sustituye lo de este ensayo para los costaleros tocados
      const tocados = new Set([...borrar, ...marcadas.map(m => m.costaleroId)]);
      this.mock.asistencias = [
        ...this.mock.asistencias.filter(a => !(a.ensayo_id === ensayoId && tocados.has(a.costalero_id))),
        ...guardadas,
      ];
    } catch (e) {
      await this.recargarEnsayo(ensayoId).catch(() => undefined); // que la pantalla vuelva a coincidir con lo guardado
      throw e;
    }
  }

  /** Vuelve a leer de Supabase la lista de un solo ensayo */
  private async recargarEnsayo(ensayoId: string): Promise<void> {
    const { data, error } = await this.auth.supabase.from('asistencias').select('*').eq('ensayo_id', ensayoId);
    if (error) throw error;
    this.mock.asistencias = [
      ...this.mock.asistencias.filter(a => a.ensayo_id !== ensayoId),
      ...(data as FilaAsistenciaDb[]).map(aAsistencia),
    ];
  }
}
