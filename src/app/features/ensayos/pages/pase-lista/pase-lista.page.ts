import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { origenInterno } from '../../../../core/utils/navegacion';
import { pasaLista } from '../../../../core/utils/eventos';
import { AsistenciasRepository } from '../../../../core/services/asistencias.repository';
import { MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { Ensayo, Costalero, Trabajadera, EstadoAsistencia } from '../../../../core/models';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

interface CostaleroConAsistencia extends Costalero {
  estado: EstadoAsistencia | null;   // null = todavía sin marcar
  notas: string;
}

@Component({
  selector: 'app-pase-lista',
  standalone: true,
  imports: [CommonModule, RouterModule, IonicModule, FormsModule, VolverFijoComponent, ContadorCaracteresDirective],
  templateUrl: './pase-lista.page.html',
  styleUrls: ['./pase-lista.page.scss'],
})
export class PaseListaPage implements OnInit {
  private route = inject(ActivatedRoute);
  private mock = inject(MockDataService);
  private router = inject(Router);
  private asistenciasRepo = inject(AsistenciasRepository);

  ensayo?: Ensayo;
  costaleros: CostaleroConAsistencia[] = [];
  trabajaderas: Trabajadera[] = [];
  guardado = signal(false);
  guardando = signal(false);
  errorGuardar = signal('');
  private temporizadorGuardado?: ReturnType<typeof setTimeout>;

  /** El paso es histórico: la lista se puede consultar, pero no modificar */
  soloLectura = false;

  /** Página a la que volver (por ejemplo "/ensayos"). Vacío = pestaña Ensayos del paso */
  origen = '';

  ngOnInit() {
    this.origen = origenInterno(this.route.snapshot.queryParamMap.get('origen'));
    const ensayoId = this.route.snapshot.paramMap.get('id') || '';
    this.ensayo = this.mock.getEnsayo(ensayoId);

    // Los eventos de tipo «otros» (igualá, convivencia...) no tienen lista: se vuelve a la agenda del paso
    if (this.ensayo && !pasaLista(this.ensayo)) {
      this.router.navigate(['/pasos', this.ensayo.paso_id], { queryParams: { tab: 'ensayos' }, replaceUrl: true });
      return;
    }

    if (this.ensayo) {
      const paso = this.mock.getPaso(this.ensayo.paso_id);
      const esHistorico = !!paso && this.mock.esHistorico(paso);
      const permisos = paso ? this.mock.permisosPaso(paso) : null;
      this.soloLectura = esHistorico || (!!permisos && !permisos.lista);
      const asistencias = this.mock.getAsistenciasByEnsayo(ensayoId);
      this.trabajaderas = this.mock.getTrabajaderasByPaso(this.ensayo.paso_id);
      const costaleros  = this.mock.getCostalerosByPaso(this.ensayo.paso_id);

      const numeroDe = (c: Costalero) => this.trabajaderas.find(t => t.id === c.trabajadera_id)?.numero ?? Number.MAX_SAFE_INTEGER;

      // Primero por trabajadera y, dentro de cada una, por orden alfabético del nombre (lo primero que se lee) y después los apellidos
      this.costaleros = costaleros
        .map(c => {
          const asistencia = asistencias.find(a => a.costalero_id === c.id);
          return {
            ...c,
            estado: asistencia?.estado ?? null,
            notas: asistencia?.notas || '',
          };
        })
        .sort((a, b) =>
          numeroDe(a) - numeroDe(b) ||
          a.nombre.localeCompare(b.nombre, 'es') ||
          a.apellidos.localeCompare(b.apellidos, 'es'));
    }
  }

  /** Número (posición) de la trabajadera de un costalero */
  numeroTrabajadera(c: Costalero): string {
    const t = this.trabajaderas.find(t => t.id === c.trabajadera_id);
    return t ? String(t.numero) : '?';
  }

  /** Marca el estado; si se pulsa el mismo botón otra vez, se desmarca */
  setEstado(costalero: CostaleroConAsistencia, estado: EstadoAsistencia) {
    if (this.soloLectura) return;
    costalero.estado = costalero.estado === estado ? null : estado;
    this.guardado.set(false);
  }

  /** Se muestra el campo de nota para ausentes y justificados */
  muestraNota(c: CostaleroConAsistencia): boolean {
    return c.estado === 'ausente' || c.estado === 'justificada';
  }

  placeholderNota(c: CostaleroConAsistencia): string {
    return c.estado === 'justificada'
      ? 'Justificación (ej: viaje, médico...)'
      : 'Motivo de la ausencia (opcional)';
  }

  async guardar() {
    if (!this.ensayo || this.soloLectura || this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');

    try {
      await this.asistenciasRepo.guardarLista(
        this.ensayo.id,
        // La nota solo tiene sentido si no está presente (el repositorio la descarta en ese caso)
        this.costaleros
          .filter(c => c.estado !== null)
          .map(c => ({ costaleroId: c.id, estado: c.estado!, notas: c.notas.trim() })),
        // Sin marcar: se borra lo que hubiera si se ha desmarcado
        this.costaleros.filter(c => c.estado === null).map(c => c.id),
      );
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      this.guardando.set(false);
      return;
    }

    this.guardando.set(false);
    this.guardado.set(true);
    clearTimeout(this.temporizadorGuardado);
    this.temporizadorGuardado = setTimeout(() => this.guardado.set(false), 2500);
  }

  etiquetaEstado(c: CostaleroConAsistencia): string {
    switch (c.estado) {
      case 'presente': return 'Presente';
      case 'ausente': return 'Ausente';
      case 'justificada': return 'Justificada';
      default: return 'Sin marcar';
    }
  }

  getPresentes(): number { return this.costaleros.filter(c => c.estado === 'presente').length; }
  getAusentes(): number  { return this.costaleros.filter(c => c.estado === 'ausente').length; }
  getJustificadas(): number { return this.costaleros.filter(c => c.estado === 'justificada').length; }
  getSinMarcar(): number { return this.costaleros.filter(c => c.estado === null).length; }
}
