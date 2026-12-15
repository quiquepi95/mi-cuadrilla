import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { PasosRepository, MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { hoyLocal } from '../../../../core/utils/fechas';
import { pasaLista } from '../../../../core/utils/eventos';
import { Paso, Trabajadera, Costalero, Ensayo, PermisosAuxiliar, PERMISOS_NINGUNO } from '../../../../core/models';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { TableroRelevosComponent } from '../../../relevos/components/tablero-relevos/tablero-relevos.component';
import { EquipoPasoComponent } from '../../../../shared/components/equipo-paso/equipo-paso.component';

@Component({
  selector: 'app-detalle-paso',
  standalone: true,
  imports: [CommonModule, RouterModule, IonicModule, TableroRelevosComponent, VolverFijoComponent, EquipoPasoComponent],
  templateUrl: './detalle-paso.page.html',
  styleUrls: ['./detalle-paso.page.scss'],
})
export class DetallePasoPage implements OnInit, AfterViewInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private mock = inject(MockDataService);
  private pasosRepo = inject(PasosRepository);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private observadorTabs?: ResizeObserver;

  paso?: Paso;
  /** Soy el capataz dueño del paso (si no, soy auxiliar: no puedo cambiar sus datos, pasarlo a histórico ni invitar) */
  esDueno = true;
  /** Permisos del usuario actual en este paso */
  permisos: PermisosAuxiliar = { costaleros: true, lista: true, relevos: true, calles_marchas: true, eventos: true };
  trabajaderas: Trabajadera[] = [];
  costaleros: Costalero[] = [];       // solo activos, ordenados
  ensayos: Ensayo[] = [];
  tabsScrollIzq = false;
  tabsScrollDer = false;
  @ViewChild('tabsBar') tabsBar?: ElementRef<HTMLElement>;
  activeTab: 'trabajaderas' | 'ensayos' | 'relevos' | 'auxiliares' = 'trabajaderas';

  // Set de persona_id que aparecen en más de un paso
  private personasEnVariosPasos = new Set<string>();

  /** El paso ya tuvo su procesión: la flecha de volver lleva a la pantalla de históricos */
  esHistorico = false;
  /** Se puede reabrir (se pasó a histórico a mano y su fecha de procesión no ha pasado) */
  puedeReabrir = false;
  /** Panel de confirmación de «Pasar a histórico» */
  confirmandoHistorico = false;
  /** Panel de confirmación de «Borrar paso» */
  confirmandoBorrar = false;

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id') || '1';
    const tab = this.route.snapshot.queryParamMap.get('tab');
    if (tab === 'trabajaderas' || tab === 'ensayos' || tab === 'relevos' || tab === 'auxiliares') {
      this.activeTab = tab;
    }
    this.paso        = this.mock.getPaso(id);
    this.esHistorico = !!this.paso && this.mock.esHistorico(this.paso);
    this.esDueno = !this.paso || this.mock.esDueno(this.paso);
    this.permisos = this.paso ? this.mock.permisosPaso(this.paso) : { ...PERMISOS_NINGUNO };
    this.puedeReabrir = !!this.paso && this.mock.puedeReabrir(this.paso);
    this.trabajaderas = this.mock.getTrabajaderasByPaso(id);
    this.costaleros  = this.mock.getCostalerosByPaso(id, false)
      // Activos primero; los inactivos van al final (el orden por calzo/apellido se mantiene)
      .sort((a, b) => Number(b.activo) - Number(a.activo));
    this.ensayos     = this.mock.getEnsayosByPaso(id);

    // Personas que están ACTIVAS en más de un paso (para badge "Varios pasos")
    const conteo = new Map<string, number>();
    for (const c of this.mock.getCostalerosVigentes().filter(x => x.activo)) {
      conteo.set(c.persona_id, (conteo.get(c.persona_id) ?? 0) + 1);
    }
    this.personasEnVariosPasos = new Set(
      [...conteo.entries()].filter(([, n]) => n > 1).map(([pid]) => pid)
    );

    // Si se abre directamente en una pestaña que queda fuera de la barra (móvil), se deja a la vista
    setTimeout(() => {
      document.querySelector('.tabs-bar .tab-btn.active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
      this.actualizarFlechasTabs();
    });
  }

  /** Recalcula las flechas cuando cambia el tamaño de la barra o de sus pestañas (iconos y fuentes cargan tarde) */
  ngAfterViewInit() {
    const barra = this.tabsBar?.nativeElement;
    if (!barra || typeof ResizeObserver === 'undefined') return;
    this.observadorTabs = new ResizeObserver(() => {
      this.actualizarFlechasTabs();
      this.cdr.detectChanges();
    });
    this.observadorTabs.observe(barra);
    Array.from(barra.children).forEach(hijo => this.observadorTabs!.observe(hijo));
  }

  ngOnDestroy() {
    this.observadorTabs?.disconnect();
  }

  /** Muestra las flechas solo si hay pestañas ocultas a ese lado */
  @HostListener('window:resize')
  actualizarFlechasTabs() {
    const barra = this.tabsBar?.nativeElement;
    if (!barra) return;
    this.tabsScrollIzq = barra.scrollLeft > 4;
    this.tabsScrollDer = barra.scrollLeft + barra.clientWidth < barra.scrollWidth - 4;
  }

  desplazarTabs(direccion: 1 | -1) {
    const barra = this.tabsBar?.nativeElement;
    barra?.scrollBy({ left: direccion * barra.clientWidth * 0.6, behavior: 'smooth' });
  }

  /** Aviso si no se pudo guardar el cambio en Supabase */
  errorGuardar = signal('');

  async pasarAHistorico() {
    if (!this.paso) return;
    this.errorGuardar.set('');
    try {
      await this.pasosRepo.archivarPaso(this.paso.id);
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      return;
    }
    this.router.navigate(['/historico']);
  }

  async reabrir() {
    if (!this.paso) return;
    this.errorGuardar.set('');
    try {
      await this.pasosRepo.reabrirPaso(this.paso.id);
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      return;
    }
    this.router.navigate(['/pasos']);
  }

  async borrarPaso() {
    if (!this.paso) return;
    this.errorGuardar.set('');
    try {
      await this.pasosRepo.eliminarPaso(this.paso.id);
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      this.confirmandoBorrar = false;
      return;
    }
    this.router.navigate(['/pasos']);
  }

  estaEnVariosPasos(c: Costalero): boolean {
    return c.activo && this.personasEnVariosPasos.has(c.persona_id);
  }

  /** Cambia de pestaña y, si la barra se desliza (móvil), deja la pestaña elegida a la vista */
  seleccionarTab(tab: 'trabajaderas' | 'ensayos' | 'relevos' | 'auxiliares', evento?: Event) {
    this.activeTab = tab;
    const boton = evento?.currentTarget as HTMLElement | null;
    boton?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  /** Costaleros de una trabajadera (activos primero, luego inactivos) */
  getCostalerosDeTrabadera(tId: string): Costalero[] {
    return this.costaleros.filter(c => c.trabajadera_id === tId);
  }

  /** Nº de costaleros ACTIVOS de una trabajadera (los inactivos no cuentan) */
  contarActivos(tId: string): number {
    return this.costaleros.filter(c => c.trabajadera_id === tId && c.activo).length;
  }

  getTotalCostalerosActivos(): number {
    return this.costaleros.filter(c => c.activo).length;
  }

  // ---- Cambiar la diferencia de altura de una trabajadera sin ir a «Editar paso» ----
  editandoDif = signal<string | null>(null);   // id de la trabajadera que se está editando
  difTexto = '';
  guardandoDif = signal(false);
  errorDif = signal('');

  editarDiferencia(t: Trabajadera) {
    this.errorDif.set('');
    this.difTexto = String(t.diferencia_altura_cm).replace('.', ',');
    this.editandoDif.set(t.id);
    setTimeout(() => (document.querySelector('.dif-input') as HTMLInputElement | null)?.select());
  }

  cancelarDiferencia() {
    this.editandoDif.set(null);
  }

  async guardarDiferencia(t: Trabajadera) {
    if (this.guardandoDif()) return;
    const valor = Math.round(Number(this.difTexto.replace(',', '.')) * 10) / 10;
    if (this.difTexto.trim() === '' || !Number.isFinite(valor) || valor < 0 || valor > 999) {
      this.errorDif.set('Pon un número entre 0 y 999.');
      return;
    }
    this.guardandoDif.set(true);
    this.errorDif.set('');
    try {
      await this.pasosRepo.guardarDiferencia(t.id, valor);
      this.editandoDif.set(null);
    } catch {
      this.errorDif.set(MENSAJE_ERROR_GUARDAR);
    } finally {
      this.guardandoDif.set(false);
    }
  }

  /** Eventos con las notas desplegadas */
  notasAbiertas = new Set<string>();

  alternarNotas(id: string) {
    if (!this.notasAbiertas.delete(id)) this.notasAbiertas.add(id);
  }

  /** Ensayos de verdad (se pasa lista); los eventos de tipo «otros» no cuentan */
  get numEnsayos(): number { return this.ensayos.filter(pasaLista).length; }

  /** Siguiente evento por fecha (de cualquier tipo): hoy o posterior, con fecha puesta y no cancelado */
  getProximoEnsayo(): Ensayo | undefined {
    const hoy = hoyLocal(); // fecha LOCAL, no UTC

    return this.ensayos
      .filter(e => !e.cancelado && !!e.fecha && e.fecha >= hoy)
      .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  }

  formatCalzo(calzo: number): string {
    return calzo === 0 ? '0 cm' : `+${calzo} cm`;
  }
}
