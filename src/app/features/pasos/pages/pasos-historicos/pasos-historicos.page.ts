import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { pasaLista } from '../../../../core/utils/eventos';
import { Paso } from '../../../../core/models';
import { fechaLarga } from '../../../../core/utils/fechas';

interface GrupoAnio {
  anio: string;
  pasos: Paso[];
}

@Component({
  selector: 'app-pasos-historicos',
  standalone: true,
  imports: [RouterModule, IonicModule],
  templateUrl: './pasos-historicos.page.html',
  styleUrls: ['./pasos-historicos.page.scss'],
})
export class PasosHistoricosPage implements OnInit {
  private mock = inject(MockDataService);

  /** Pasos históricos agrupados por año de procesión (el año más reciente primero) */
  grupos: GrupoAnio[] = [];
  total = 0;

  ngOnInit() {
    const pasos = this.mock.getPasosHistoricos(); // ya vienen del más reciente al más antiguo
    this.total = pasos.length;
    const porAnio = new Map<string, Paso[]>();
    for (const p of pasos) {
      const anio = this.mock.fechaDeHistorico(p).slice(0, 4);
      porAnio.set(anio, [...(porAnio.get(anio) ?? []), p]);
    }
    this.grupos = [...porAnio.entries()].map(([anio, lista]) => ({ anio, pasos: lista }));
  }

  getInitials(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }

  getTotalCostaleros(pasoId: string): number {
    return this.mock.getCostalerosByPaso(pasoId).length;
  }

  /** Soy el capataz dueño del paso (copiar un paso es cosa del dueño) */
  esDueno(paso: Paso): boolean {
    return this.mock.esDueno(paso);
  }

  getTotalEnsayos(pasoId: string): number {
    return this.mock.getEnsayosByPaso(pasoId).filter(pasaLista).length;
  }

  /** Texto de la fecha de la tarjeta: la procesión, o el día en que se pasó a histórico a mano */
  textoFecha(p: Paso): string {
    const f = this.mock.fechaDeHistorico(p);
    if (!f) return '';
    const procesionPasada = !!p.fecha_procesion && p.fecha_procesion === f;
    return `${procesionPasada ? 'Procesión' : 'Pasado a histórico'}: ${fechaLarga(f)}`;
  }
}