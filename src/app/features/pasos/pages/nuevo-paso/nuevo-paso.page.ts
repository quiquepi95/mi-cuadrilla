import { ChangeDetectorRef, Component, OnDestroy, inject, signal } from '@angular/core';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

import { RouterModule, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { PasosRepository, MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { EnsayosRepository } from '../../../../core/services/ensayos.repository';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { AtrasService } from '../../../../core/services/atras.service';
import { Paso, TipoEvento } from '../../../../core/models';
import { COLORES_PRESET } from '../../../../core/constants/colores';
import { fechaProcesionPorDefecto } from '../../../../core/utils/fechas';
import { pasaLista } from '../../../../core/utils/eventos';
import { SelectorTipoEventoComponent } from '../../../../shared/components/selector-tipo-evento/selector-tipo-evento.component';
import { AvisoFechaProcesionComponent } from '../../../../shared/components/aviso-fecha-procesion/aviso-fecha-procesion.component';

interface EnsayoForm {
  tipo: TipoEvento;
  descripcion: string;
  fecha: string;
  lugar: string;
}

@Component({
  selector: 'app-nuevo-paso',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule, VolverFijoComponent, AvisoFechaProcesionComponent, ContadorCaracteresDirective, SelectorTipoEventoComponent],
  templateUrl: './nuevo-paso.page.html',
  styleUrls: ['./nuevo-paso.page.scss'],
})
export class NuevoPasoPage implements OnDestroy {
  private mock = inject(MockDataService);
  private pasosRepo = inject(PasosRepository);
  private ensayosRepo = inject(EnsayosRepository);
  private router = inject(Router);
  private atras = inject(AtrasService);
  private cdr = inject(ChangeDetectorRef);
  /** Mientras se está en el paso 2, el botón atrás del móvil vuelve al paso 1 en vez de salir */
  private quitarAtras?: () => void;


  // ---- Paso actual del wizard ----
  step: 1 | 2 = 1;

  // ---- Formulario paso 1: datos del paso ----
  nombre            = '';
  hermandad         = '';
  numTrabajaderas: number | null = null;
  capacidadTrabadadera: number | null = null;
  color             = '#c9a84c';
  fechaProcesion    = '';

  coloresPreset     = COLORES_PRESET;
  colorPersonalizado = false;

  // ---- Formulario paso 2: ensayos ----
  ensayos: EnsayoForm[] = [];

  // ---- Estado ----
  submitted = false;
  ensayosSubmitted = false;

  // ---- Sugerencias del histórico (pasos que ya tuviste, sin repetir nombres) ----
  sugerencias: Paso[] = [];
  mostrarSugerencias = false;
  /** Paso del histórico elegido en las sugerencias: se ofrece copiar sus datos */
  pasoElegido?: Paso;

  onNombreInput() {
    this.pasoElegido = undefined;
    this.actualizarSugerencias();
  }

  onNombreFocus() {
    this.actualizarSugerencias();
  }

  private actualizarSugerencias() {
    this.sugerencias = this.mock.buscarPasosHistoricos(this.nombre);
    this.mostrarSugerencias = this.sugerencias.length > 0;
  }

  seleccionarSugerencia(p: Paso) {
    this.nombre = p.nombre;
    this.hermandad = p.descripcion ?? '';
    this.pasoElegido = p;
    this.sugerencias = [];
    this.mostrarSugerencias = false;
  }

  cerrarSugerencias() {
    // pequeño retraso para que el clic en una sugerencia se procese antes
    setTimeout(() => { this.mostrarSugerencias = false; this.cdr.markForCheck(); }, 150);
  }

  /** Año de la procesión (o del paso a histórico) de un paso del histórico */
  anioDe(p: Paso): string {
    return this.mock.fechaDeHistorico(p).slice(0, 4);
  }

  /** Ir a copiar el paso elegido (elegir qué se copia y crearlo) */
  copiarElegido() {
    if (this.pasoElegido) this.router.navigate(['/pasos', this.pasoElegido.id, 'copiar']);
  }

  // ---- Paso 1 ----
  get nombreInvalido(): boolean {
    return this.submitted && !this.nombre.trim();
  }

  seleccionarColor(hex: string) {
    this.color = hex;
    this.colorPersonalizado = false;
  }

  activarColorPersonalizado() {
    this.colorPersonalizado = true;
  }

  continuar() {
    this.submitted = true;
    if (!this.nombre.trim()) return;
    this.submitted = false;
    this.step = 2;
    this.quitarAtras?.();
    this.quitarAtras = this.atras.registrar(() => this.volver());
  }

  // ---- Paso 2: ensayos ----
  agregarEnsayo() {
    const num = this.ensayos.filter(pasaLista).length + 1; // «otros» no cuenta en la numeración
    this.ensayos.push({ tipo: 'ensayo', descripcion: `Ensayo ${num}`, fecha: '', lugar: '' });
  }

  eliminarEnsayo(index: number) {
    this.ensayos.splice(index, 1);
    this.renumerar();
  }

  /** Re-numera los ensayos con nombre por defecto («Ensayo 3»); los eventos de tipo «otros» no cuentan */
  renumerar() {
    let n = 0;
    for (const e of this.ensayos) {
      if (!pasaLista(e)) continue;
      n++;
      if (/^Ensayo \d+$/.test(e.descripcion)) e.descripcion = `Ensayo ${n}`;
    }
  }

  // ---- Guardar ----
  fechaEnsayoInvalida(e: EnsayoForm): boolean {
    return this.ensayosSubmitted && !e.fecha;
  }

  /** "Crear paso": exige que todos los ensayos añadidos tengan fecha */
  guardar() {
    this.ensayosSubmitted = true;
    if (this.ensayos.some(e => !e.fecha)) return;
    this.crear();
  }

  /** "Ahora no": crea el paso sin ensayos (descarta las filas que haya a medias) */
  saltarEnsayos() {
    this.ensayos = [];
    this.crear();
  }

  /** Mientras se guarda en Supabase se bloquean los botones; si falla, se avisa y se puede reintentar */
  guardando = signal(false);
  errorGuardar = signal('');

  private async crear() {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');

    try {
      const n = this.numTrabajaderas ?? 0;
      const paso = await this.pasosRepo.crearPaso(
        {
          nombre: this.nombre.trim(),
          descripcion: this.hermandad.trim() || undefined,
          num_trabajaderas: n,
          capacidad_trabajadera: this.capacidadTrabadadera ?? 0,
          color: this.color,
          // Sin fecha, se pone el siguiente 1 de junio (ver el aviso bajo el campo)
          fecha_procesion: this.fechaProcesion || fechaProcesionPorDefecto(),
        },
        // Trabajaderas vacías
        Array.from({ length: n }, (_, i) => ({ numero: i + 1, diferencia_altura_cm: 0 })),
      );

      // Ensayos. Si fallan, se deshace el paso recién creado para no dejarlo a medias y poder reintentar
      try {
        await this.ensayosRepo.crearVarios(
          paso.id,
          this.ensayos.map(e => ({ fecha: e.fecha || '', tipo: e.tipo, descripcion: e.descripcion, lugar: e.lugar || undefined })),
        );
      } catch (e) {
        await this.pasosRepo.eliminarPaso(paso.id).catch(() => undefined);
        throw e;
      }

      this.router.navigate(['/pasos', paso.id]);    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
    } finally {
      this.guardando.set(false);
    }
  }

  volver() {
    this.step = 1;
    this.quitarAtras?.();
    this.quitarAtras = undefined;
  }

  ngOnDestroy() {
    this.quitarAtras?.();
  }
}
