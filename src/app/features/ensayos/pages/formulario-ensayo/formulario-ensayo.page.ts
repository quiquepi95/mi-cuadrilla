import { Component, OnInit, inject, signal } from '@angular/core';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { EnsayosRepository } from '../../../../core/services/ensayos.repository';
import { MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { origenInterno } from '../../../../core/utils/navegacion';
import { Ensayo, Paso, TipoEvento } from '../../../../core/models';
import { pasaLista } from '../../../../core/utils/eventos';
import { SelectorTipoEventoComponent } from '../../../../shared/components/selector-tipo-evento/selector-tipo-evento.component';

/**
 * Formulario de ensayo: sirve para CREAR (/pasos/:pasoId/ensayos/nuevo)
 * y para EDITAR (/pasos/:pasoId/ensayos/:id/editar).
 */
@Component({
  selector: 'app-formulario-ensayo',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule, VolverFijoComponent, ContadorCaracteresDirective, SelectorTipoEventoComponent],
  templateUrl: './formulario-ensayo.page.html',
  styleUrls: ['./formulario-ensayo.page.scss'],
})
export class FormularioEnsayoPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private mock = inject(MockDataService);
  private ensayosRepo = inject(EnsayosRepository);


  paso?: Paso;
  ensayo?: Ensayo;          // solo en modo edición
  modoEdicion = false;
  noEncontrado = false;

  tipo: TipoEvento = 'ensayo';
  descripcion = '';
  fecha       = '';
  lugar       = '';
  notas       = '';
  cancelado   = false;
  motivo      = '';

  confirmandoBorrado = false;
  submitted = false;

  /** Página a la que volver al terminar (por ejemplo "/ensayos"). Vacío = pestaña Ensayos del paso */
  origen = '';

  ngOnInit() {
    const pasoId = this.route.snapshot.paramMap.get('pasoId') || '';
    const id     = this.route.snapshot.paramMap.get('id');

    // Solo se aceptan rutas internas de la app
    this.origen = origenInterno(this.route.snapshot.queryParamMap.get('origen'));

    this.paso = this.mock.getPaso(pasoId);
    if (!this.paso) { this.noEncontrado = true; return; }

    if (id) {
      this.modoEdicion = true;
      this.ensayo = this.mock.getEnsayo(id);
      if (!this.ensayo || this.ensayo.paso_id !== pasoId) { this.noEncontrado = true; return; }

      this.tipo        = this.ensayo.tipo ?? 'ensayo';
      this.descripcion = this.ensayo.descripcion ?? '';
      this.fecha       = this.ensayo.fecha ?? '';
      this.lugar       = this.ensayo.lugar ?? '';
      this.notas       = this.ensayo.notas ?? '';
      this.cancelado   = !!this.ensayo.cancelado;
      this.motivo      = this.ensayo.motivo_cancelacion ?? '';
    } else {
      // Nombre por defecto: Ensayo N+1 (se puede cambiar por Mudá, Retranqueo...)
      this.descripcion = `Ensayo ${this.mock.getEnsayosByPaso(pasoId).filter(pasaLista).length + 1}`;
    }
  }

  get descripcionInvalida(): boolean { return this.submitted && !this.descripcion.trim(); }
  get fechaInvalida(): boolean       { return this.submitted && !this.fecha; }

  /** Al quitar la cancelación, el motivo deja de tener sentido y se borra */
  onCanceladoChange(valor: boolean) {
    this.cancelado = valor;
    if (!valor) this.motivo = '';
  }

  guardando = signal(false);
  errorGuardar = signal('');

  async guardar() {
    this.submitted = true;
    if (!this.descripcion.trim() || !this.fecha || !this.paso || this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');

    try {
      if (this.modoEdicion && this.ensayo) {
        await this.ensayosRepo.guardar(this.ensayo.id, {
          descripcion: this.descripcion.trim(),
          fecha: this.fecha,
          tipo: this.tipo,
          lugar: this.lugar.trim() || undefined,
          notas: this.notas.trim() || undefined,
          cancelado: this.cancelado,
          motivo_cancelacion: this.motivo.trim() || undefined,
        });
      } else {
        await this.ensayosRepo.crear(this.paso.id, {
          fecha: this.fecha,
          tipo: this.tipo,
          descripcion: this.descripcion.trim(),
          lugar: this.lugar.trim() || undefined,
          notas: this.notas.trim() || undefined,
        });
      }
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      this.guardando.set(false);
      return;
    }

    this.guardando.set(false);
    this.volver();
  }

  pedirBorrado()     { this.confirmandoBorrado = true; }
  cancelarBorrado()  { this.confirmandoBorrado = false; }

  async confirmarBorrado() {
    if (!this.ensayo || this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');
    try {
      await this.ensayosRepo.eliminar(this.ensayo.id);
    } catch {
      this.errorGuardar.set('No se pudo eliminar el ensayo. Comprueba la conexión e inténtalo de nuevo.');
      this.guardando.set(false);
      return;
    }
    this.guardando.set(false);
    this.volver();
  }
  private volver() {
    if (this.origen) {
      this.router.navigateByUrl(this.origen);
      return;
    }
    this.router.navigate(['/pasos', this.paso!.id], { queryParams: { tab: 'ensayos' } });
  }
}
