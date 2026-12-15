import { Component, OnInit, inject, signal } from '@angular/core';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { PasosRepository, MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { COLORES_PRESET } from '../../../../core/constants/colores';
import { fechaProcesionPorDefecto } from '../../../../core/utils/fechas';
import { AvisoFechaProcesionComponent } from '../../../../shared/components/aviso-fecha-procesion/aviso-fecha-procesion.component';
import { Paso } from '../../../../core/models';

/**
 * Borrador de una trabajadera mientras se edita.
 * Nada se aplica a los datos reales hasta pulsar "Guardar cambios".
 * El id es la identidad de la trabajadera (sus costaleros y su diferencia de altura van ligados al id);
 * el número que se muestra es solo su POSICIÓN en la lista.
 */
interface TrabajaderaDraft {
  id: string;
  nuevo: boolean;
  diferencia: string;   // texto libre; se parsea al guardar (acepta coma o punto)
  costaleros: number;   // todos los registros asignados (activos y de baja)
  activos: number;
}

interface Movimiento { desde: string; hasta: string; }

@Component({
  selector: 'app-editar-paso',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule, VolverFijoComponent, AvisoFechaProcesionComponent, ContadorCaracteresDirective],
  templateUrl: './editar-paso.page.html',
  styleUrls: ['./editar-paso.page.scss'],
})
export class EditarPasoPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private mock = inject(MockDataService);
  private pasosRepo = inject(PasosRepository);


  paso?: Paso;
  /** Soy el capataz dueño: solo él cambia nombre, hermandad, fecha y color (un auxiliar, solo las trabajaderas) */
  esDueno = true;

  // ---- Datos del paso ----
  nombre         = '';
  hermandad      = '';
  fechaProcesion = '';
  capacidad: number | null = null;
  color          = '#c9a84c';
  colorPersonalizado = false;
  coloresPreset  = COLORES_PRESET;

  // ---- Trabajaderas (borrador) ----
  draft: TrabajaderaDraft[] = [];
  private removidas: string[] = [];          // ids de trabajaderas existentes que se van a eliminar
  private movimientos: Movimiento[] = [];    // costaleros que cambian de trabajadera, en orden

  // ---- Quitar trabajadera con costaleros ----
  pendienteQuitar?: TrabajaderaDraft;
  destinoId = '';

  submitted = false;

  /** ids de trabajaderas con la lista de costaleros desplegada */
  trabListaAbierta = new Set<string>();

  toggleListaCostaleros(id: string) {
    if (!this.trabListaAbierta.delete(id)) this.trabListaAbierta.add(id);
  }

  getCostalerosActivosDe(trabId: string): { nombre: string; apellidos: string; alias?: string }[] {
    if (!this.paso) return [];
    return this.mock.costaleros
      .filter(c => c.trabajadera_id === trabId && c.activo && c.paso_id === this.paso!.id)
      .map(c => ({ nombre: c.nombre, apellidos: c.apellidos, alias: c.alias }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre) || a.apellidos.localeCompare(b.apellidos));
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.paso = this.mock.getPaso(id);
    if (!this.paso) return;
    this.esDueno = this.mock.esDueno(this.paso);

    this.nombre         = this.paso.nombre;
    this.hermandad      = this.paso.descripcion ?? '';
    this.fechaProcesion = this.paso.fecha_procesion ?? '';
    this.capacidad      = this.paso.capacidad_trabajadera;
    this.color          = this.paso.color ?? '#c9a84c';
    this.colorPersonalizado = !this.coloresPreset.some(c => c.hex === this.color);

    this.draft = this.mock.getTrabajaderasByPaso(id).map(t => {
      const registros = this.mock.costaleros.filter(c => c.trabajadera_id === t.id);
      return {
        id: t.id,
        nuevo: false,
        diferencia: String(t.diferencia_altura_cm).replace('.', ','),
        costaleros: registros.length,
        activos: registros.filter(c => c.activo).length,
      };
    });
  }

  // ---- Color ----
  seleccionarColor(hex: string) { this.color = hex; this.colorPersonalizado = false; }
  activarColorPersonalizado()   { this.colorPersonalizado = true; }

  get nombreInvalido(): boolean { return this.submitted && !this.nombre.trim(); }

  // ---- Posición / orden ----
  posicion(item: TrabajaderaDraft): number { return this.draft.indexOf(item) + 1; }

  subir(i: number) {
    if (i <= 0) return;
    [this.draft[i - 1], this.draft[i]] = [this.draft[i], this.draft[i - 1]];
  }

  bajar(i: number) {
    if (i >= this.draft.length - 1) return;
    [this.draft[i + 1], this.draft[i]] = [this.draft[i], this.draft[i + 1]];
  }

  // ---- Nº de trabajaderas ----
  sumar() {
    if (this.draft.length >= 20) return;
    this.pendienteQuitar = undefined;
    this.draft.push({
      id: crypto.randomUUID(),
      nuevo: true,
      diferencia: '0',
      costaleros: 0,
      activos: 0,
    });
  }

  /** Quita la ÚLTIMA trabajadera de la lista (para quitar otra, primero se baja con las flechas) */
  restar() {
    if (this.draft.length <= 1) return;
    const ultima = this.draft[this.draft.length - 1];

    if (ultima.costaleros === 0) {
      this.quitarDelBorrador(ultima);
      return;
    }

    // Tiene costaleros: preguntar a qué trabajadera se mueven
    this.pendienteQuitar = ultima;
    this.destinoId = this.draft[this.draft.length - 2].id;
  }

  get destinos(): TrabajaderaDraft[] {
    return this.draft.filter(t => t !== this.pendienteQuitar);
  }

  descripcionCostaleros(item: TrabajaderaDraft): string {
    const bajas = item.costaleros - item.activos;
    const base  = `${item.activos} costalero${item.activos !== 1 ? 's' : ''}`;
    return bajas > 0 ? `${base} y ${bajas} de baja` : base;
  }

  confirmarQuitar() {
    const pend = this.pendienteQuitar;
    const destino = this.draft.find(t => t.id === this.destinoId);
    if (!pend || !destino) return;

    destino.costaleros += pend.costaleros;
    destino.activos    += pend.activos;
    this.movimientos.push({ desde: pend.id, hasta: destino.id });

    this.quitarDelBorrador(pend);
    this.pendienteQuitar = undefined;
  }

  cancelarQuitar() { this.pendienteQuitar = undefined; }

  private quitarDelBorrador(item: TrabajaderaDraft) {
    this.draft = this.draft.filter(t => t !== item);
    if (!item.nuevo) this.removidas.push(item.id);
  }

  // ---- Guardar ----
  guardando = signal(false);
  errorGuardar = signal('');

  async guardar() {
    this.submitted = true;
    if (!this.nombre.trim() || !this.paso || this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');

    // Paso, trabajaderas y costaleros que cambian de trabajadera, en Supabase (el número de cada trabajadera es su posición en la lista)
    try {
      await this.pasosRepo.guardarPaso(
        this.paso.id,
        {
          nombre: this.nombre.trim(),
          descripcion: this.hermandad.trim() || undefined,
          num_trabajaderas: this.draft.length,
          capacidad_trabajadera: this.capacidad ?? 0,
          color: this.color,
          fecha_procesion: this.fechaProcesion || fechaProcesionPorDefecto(),
        },
        this.draft.map((item, i) => ({ id: item.id, numero: i + 1, diferencia_altura_cm: Math.max(0, Math.round(Number(String(item.diferencia).replace(',', '.')) * 10) / 10) || 0, nueva: item.nuevo })),
        this.removidas,
        this.movimientos,
      );
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      this.guardando.set(false);
      return;
    }

    this.guardando.set(false);
    this.router.navigate(['/pasos', this.paso.id]);
  }
}