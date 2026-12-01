import { Injectable, inject } from '@angular/core';
import { MockDataService } from './mock-data.service';
import { PasosRepository } from './pasos.repository';
import { EnsayosRepository } from './ensayos.repository';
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
  private pasosRepo = inject(PasosRepository);
  private ensayosRepo = inject(EnsayosRepository);
  private relevos = inject(RelevosService);

  /** Crea un paso nuevo a partir de `origenId` con lo elegido. Devuelve el id del paso nuevo. Lanza un error si no se pudo guardar. */
  async copiar(origenId: string, o: OpcionesCopiaPaso): Promise<string | undefined> {
    const origen = this.mock.getPaso(origenId);
    if (!origen) return undefined;

    const ahora = new Date().toISOString();
    const trabajaderas = o.trabajaderas ? this.mock.getTrabajaderasByPaso(origenId) : [];

    // Paso y trabajaderas, en Supabase
    const nuevo = await this.pasosRepo.crearPaso(
      {
        nombre: o.nombre.trim(),
        descripcion: origen.descripcion,
        num_trabajaderas: o.trabajaderas ? origen.num_trabajaderas : 0,
        capacidad_trabajadera: o.trabajaderas ? origen.capacidad_trabajadera : 0,
        color: o.color ? (origen.color ?? COLOR_POR_DEFECTO) : COLOR_POR_DEFECTO,
        fecha_procesion: o.fecha_procesion || fechaProcesionPorDefecto(),
      },
      trabajaderas.map(t => ({ numero: t.numero, diferencia_altura_cm: t.diferencia_altura_cm })),
    );
    const nuevoId = nuevo.id;
    // Ensayos (solo descripción y lugar; sin fecha). Si fallan, se deshace el paso nuevo para no dejarlo a medias
    if (o.ensayos) {
      try {
        await this.ensayosRepo.crearVarios(
          nuevoId,
          this.mock.getEnsayosByPaso(origenId).map(e => ({ fecha: '', tipo: e.tipo, descripcion: e.descripcion, lugar: e.lugar })),
        );
      } catch (e) {
        await this.pasosRepo.eliminarPaso(nuevoId).catch(() => undefined);
        throw e;
      }
    }
    if (o.relevos && o.trabajaderas) {
      const n = this.relevos.getRelevos(origenId).length;
      if (n > 0) this.relevos.configurar(nuevoId, n);
    }

    return nuevoId;
  }
}