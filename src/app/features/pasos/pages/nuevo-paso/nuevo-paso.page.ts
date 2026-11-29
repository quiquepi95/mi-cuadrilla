import { ChangeDetectorRef, Component, OnDestroy, inject } from '@angular/core';

import { RouterModule, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { AtrasService } from '../../../../core/services/atras.service';
import { Paso } from '../../../../core/models';
import { COLORES_PRESET } from '../../../../core/constants/colores';
import { fechaProcesionPorDefecto } from '../../../../core/utils/fechas';
import { AvisoFechaProcesionComponent } from '../../../../shared/components/aviso-fecha-procesion/aviso-fecha-procesion.component';

interface EnsayoForm {
  descripcion: string;
  fecha: string;
  lugar: string;
}

@Component({
  selector: 'app-nuevo-paso',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule, VolverFijoComponent, AvisoFechaProcesionComponent],
  templateUrl: './nuevo-paso.page.html',
  styleUrls: ['./nuevo-paso.page.scss'],
})
export class NuevoPasoPage implements OnDestroy {
  private mock = inject(MockDataService);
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
    const num = this.ensayos.length + 1;
    this.ensayos.push({ descripcion: `Ensayo ${num}`, fecha: '', lugar: '' });
  }

  eliminarEnsayo(index: number) {
    this.ensayos.splice(index, 1);
    // Re-numerar los que tengan descripción por defecto
    this.ensayos.forEach((e, i) => {
      if (/^Ensayo \d+$/.test(e.descripcion)) {
        e.descripcion = `Ensayo ${i + 1}`;
      }
    });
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

  private crear() {
    const nuevoId = String(this.mock.pasos.length + 1 + Date.now()).slice(-6);

    // Añadir paso al mock
    this.mock.pasos.push({
      id: nuevoId,
      nombre: this.nombre.trim(),
      descripcion: this.hermandad.trim() || undefined,
      imagen_url: '',
      owner_id: 'user-1',
      num_trabajaderas: this.numTrabajaderas ?? 0,
      capacidad_trabajadera: this.capacidadTrabadadera ?? 0,
      color: this.color,
      // Sin fecha, se pone el siguiente 1 de junio (ver el aviso bajo el campo)
      fecha_procesion: this.fechaProcesion || fechaProcesionPorDefecto(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // Añadir trabajaderas vacías
    if (this.numTrabajaderas) {
      for (let i = 1; i <= this.numTrabajaderas; i++) {
        this.mock.trabajaderas.push({
          id: `t-${nuevoId}-${i}`,
          paso_id: nuevoId,
          numero: i,
          diferencia_altura_cm: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }

    // Añadir ensayos
    this.ensayos.forEach((e, i) => {
      this.mock.ensayos.push({
        id: `e-${nuevoId}-${i}`,
        paso_id: nuevoId,
        fecha: e.fecha || '',
        descripcion: e.descripcion,
        lugar: e.lugar || undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    });

    this.router.navigate(['/pasos', nuevoId]);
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
