import { Injectable, inject } from '@angular/core';
import { MockDataService } from './mock-data.service';
import { RelevosService } from './relevos.service';
import { fechaProcesionPorDefecto } from '../utils/fechas';

/** Qué se copia de un paso al crear uno nuevo a partir de él. Los costaleros y las asistencias nunca se copian. */
export interface OpcionesCopiaPaso {
  nombre: string;
  fecha_procesion?: string;   // vacío = siguiente 1 de junio
  color: boolean;
  trabajaderas: boolean;      // número, costaleros por trabajadera y diferencias de altura
  ensayos: boolean;           // solo descripción y lugar: las fechas serán distintas, se dejan vacías
  relevos: boolean;           // solo el número de relevos (necesita las trabajaderas)
}

export const COLOR_POR_DEFECTO = '#c9a84c';

@Injectable({ providedIn: 'root' })
export class CopiarPasoService {
  private mock = inject(MockDataService);
  private relevos = inject(RelevosService);

  /** Crea un paso nuevo a partir de `origenId` con lo elegido. Devuelve el id del paso nuevo. */
  copiar(origenId: string, o: OpcionesCopiaPaso): string | undefined {
    const origen = this.mock.getPaso(origenId);
    if (!origen) return undefined;

    const ahora = new Date().toISOString();
    const nuevoId = String(this.mock.pasos.length + 1 + Date.now()).slice(-6);
    const trabajaderas = o.trabajaderas ? this.mock.getTrabajaderasByPaso(origenId) : [];

    this.mock.pasos.push({
      id: nuevoId,
      nombre: o.nombre.trim(),
      descripcion: origen.descripcion,
      imagen_url: '',
      owner_id: origen.owner_id,
      num_trabajaderas: o.trabajaderas ? origen.num_trabajaderas : 0,
      capacidad_trabajadera: o.trabajaderas ? origen.capacidad_trabajadera : 0,
      color: o.color ? origen.color : COLOR_POR_DEFECTO,
      fecha_procesion: o.fecha_procesion || fechaProcesionPorDefecto(),
      created_at: ahora,
      updated_at: ahora,
    });

    for (const t of trabajaderas) {
      this.mock.trabajaderas.push({
        id: `t-${nuevoId}-${t.numero}`,
        paso_id: nuevoId,
        numero: t.numero,
        diferencia_altura_cm: t.diferencia_altura_cm,
        created_at: ahora,
        updated_at: ahora,
      });
    }

    if (o.ensayos) {
      this.mock.getEnsayosByPaso(origenId).forEach((e, i) => {
        this.mock.ensayos.push({
          id: `e-${nuevoId}-${i}`,
          paso_id: nuevoId,
          fecha: '',
          descripcion: e.descripcion,
          lugar: e.lugar,
          created_at: ahora,
          updated_at: ahora,
        });
      });
    }

    if (o.relevos && o.trabajaderas) {
      const n = this.relevos.getRelevos(origenId).length;
      if (n > 0) this.relevos.configurar(nuevoId, n);
    }

    return nuevoId;
  }
}