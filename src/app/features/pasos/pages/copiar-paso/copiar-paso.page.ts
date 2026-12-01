import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { RelevosService } from '../../../../core/services/relevos.service';
import { MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { CopiarPasoService } from '../../../../core/services/copiar-paso.service';
import { fechaProcesionPorDefecto } from '../../../../core/utils/fechas';
import { Paso } from '../../../../core/models';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { AvisoFechaProcesionComponent } from '../../../../shared/components/aviso-fecha-procesion/aviso-fecha-procesion.component';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

/** Crea un paso nuevo a partir de otro (normalmente uno histórico), eligiendo qué se copia */
@Component({
  selector: 'app-copiar-paso',
  standalone: true,
  imports: [RouterModule, FormsModule, IonicModule, VolverFijoComponent, AvisoFechaProcesionComponent, ContadorCaracteresDirective],
  templateUrl: './copiar-paso.page.html',
  styleUrls: ['./copiar-paso.page.scss'],
})
export class CopiarPasoPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private mock = inject(MockDataService);
  private relevosService = inject(RelevosService);
  private copiarService = inject(CopiarPasoService);

  origen?: Paso;
  anioOrigen = '';

  // Resumen de lo que tiene el paso de origen
  numTrabajaderas = 0;
  numEnsayos = 0;
  numRelevos = 0;

  // Formulario
  nombre = '';
  fechaProcesion = '';
  copiarColor = true;
  copiarTrabajaderas = true;
  copiarEnsayos = true;
  copiarRelevos = true;
  submitted = false;

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.origen = this.mock.getPaso(id);
    if (!this.origen) return;

    this.nombre = this.origen.nombre;
    this.anioOrigen = this.mock.fechaDeHistorico(this.origen).slice(0, 4);
    this.numTrabajaderas = this.mock.getTrabajaderasByPaso(id).length;
    this.numEnsayos = this.mock.getEnsayosByPaso(id).length;
    this.numRelevos = this.relevosService.getRelevos(id).length;

    // Lo que el paso no tiene, no se ofrece copiarlo
    this.copiarTrabajaderas = this.numTrabajaderas > 0;
    this.copiarEnsayos = this.numEnsayos > 0;
    this.copiarRelevos = this.numRelevos > 0 && this.numTrabajaderas > 0;
  }

  get nombreInvalido(): boolean { return this.submitted && !this.nombre.trim(); }

  /** Los relevos son una cuadrícula de trabajaderas: sin copiar las trabajaderas no tienen sentido */
  get relevosDisponibles(): boolean { return this.numRelevos > 0 && this.copiarTrabajaderas; }

  alCambiarTrabajaderas() {
    if (!this.copiarTrabajaderas) this.copiarRelevos = false;
  }

  /** Fecha que se pondrá si no se indica ninguna (para el texto de ayuda) */
  get fechaPorDefecto(): string { return fechaProcesionPorDefecto(); }

  guardando = signal(false);
  errorGuardar = signal('');

  async crear() {
    this.submitted = true;
    if (!this.origen || !this.nombre.trim() || this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');
    try {
      const nuevoId = await this.copiarService.copiar(this.origen.id, {
        nombre: this.nombre,
        fecha_procesion: this.fechaProcesion,
        color: this.copiarColor,
        trabajaderas: this.copiarTrabajaderas && this.numTrabajaderas > 0,
        ensayos: this.copiarEnsayos && this.numEnsayos > 0,
        relevos: this.copiarRelevos && this.relevosDisponibles,
      });
      if (nuevoId) this.router.navigate(['/pasos', nuevoId]);
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
    } finally {
      this.guardando.set(false);
    }
  }
}