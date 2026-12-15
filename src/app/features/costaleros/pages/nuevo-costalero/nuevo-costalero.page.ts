import { ChangeDetectorRef, Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { PersonasService, Persona } from '../../../../core/services/personas.service';
import { CostalerosRepository } from '../../../../core/services/costaleros.repository';
import { MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { Trabajadera, Paso, Costalero } from '../../../../core/models';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';

export type AlertaDuplicado = 'telefono_existe' | 'nombre_similar' | null;

@Component({
  selector: 'app-nuevo-costalero',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule, VolverFijoComponent, ContadorCaracteresDirective],
  templateUrl: './nuevo-costalero.page.html',
  styleUrls: ['./nuevo-costalero.page.scss'],
})
export class NuevoCostaleroPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private mock = inject(MockDataService);
  private personas = inject(PersonasService);
  private costalerosRepo = inject(CostalerosRepository);
  private cdr = inject(ChangeDetectorRef);
  /** Para descartar las respuestas de búsquedas antiguas si llegan fuera de orden */
  private numBusqueda = 0;


  paso?: Paso;
  trabajaderas: Trabajadera[] = [];

  // ---- Campos del formulario ----
  nombre        = '';
  apellidos     = '';
  telefono      = '';
  alias         = '';
  trabajaderaId = '';
  calzo_cm = '';          // texto libre; se parsea al guardar (acepta coma o punto)
  es_aspirante  = false;

  // ---- Autocompletar ----
  sugerencias: Persona[] = [];
  mostrarSugerencias    = false;
  personaSeleccionada?: Persona;   // persona vinculada por autocompletar

  // ---- Alertas de duplicado ----
  alertaDuplicado: AlertaDuplicado = null;
  personaDuplicada?: Persona;

  // ---- Estado ----
  submitted  = false;
  guardando  = signal(false);
  errorGuardar = signal('');

  private busqueda$ = new Subject<string>();
  private destroy$  = new Subject<void>();

  ngOnInit() {
    const pasoId = this.route.snapshot.paramMap.get('pasoId') || '';
    this.paso        = this.mock.getPaso(pasoId);
    this.trabajaderas = this.mock.getTrabajaderasByPaso(pasoId);

    // Autocompletar con debounce
    this.busqueda$.pipe(
      debounceTime(200),
      distinctUntilChanged(),
      takeUntil(this.destroy$),
    ).subscribe(texto => {
      // Un auxiliar busca en su catálogo y en el del dueño del paso (en la base de datos); el dueño, en el suyo
      if (this.paso && !this.mock.esDueno(this.paso)) {
        void this.buscarEnLosDosCatalogos(texto);
        return;
      }
      this.sugerencias       = this.personas.buscar(texto);
      this.mostrarSugerencias = this.sugerencias.length > 0;
    });
  }

  private async buscarEnLosDosCatalogos(texto: string) {
    const mia = ++this.numBusqueda;
    let encontradas: Persona[] = [];
    if (texto.trim().length >= 2) {
      try {
        encontradas = await this.costalerosRepo.buscarPersonas(this.paso!.id, texto);
      } catch {
        encontradas = [];
      }
    }
    if (mia !== this.numBusqueda) return; // ya hay una búsqueda más reciente
    this.sugerencias = encontradas;
    this.mostrarSugerencias = encontradas.length > 0;
    this.cdr.detectChanges();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ---- Autocompletar ----
  onNombreInput() {
    this.personaSeleccionada = undefined;
    this.alertaDuplicado     = null;
    const texto = `${this.nombre} ${this.apellidos}`.trim();
    this.busqueda$.next(texto);
  }

  onApellidosInput() {
    this.onNombreInput();
  }

  seleccionarSugerencia(p: Persona) {
    this.nombre              = p.nombre;
    this.apellidos           = p.apellidos;
    this.telefono            = p.telefono;
    this.alias               = p.alias ?? '';
    this.personaSeleccionada = p;
    this.sugerencias         = [];
    this.mostrarSugerencias  = false;
    this.alertaDuplicado     = null;
  }

  cerrarSugerencias() {
    // pequeño delay para que el click en sugerencia se procese antes
    setTimeout(() => { this.mostrarSugerencias = false; }, 150);
  }

  // ---- Validación de duplicado al salir del campo teléfono ----
  onTelefonoBlur() {
    if (!this.telefono || this.personaSeleccionada) return;

    const existente = this.personas.buscarPorTelefono(this.telefono);
    if (existente) {
      // Teléfono exacto ya existe en otra persona
      const mismoNombre =
        existente.nombre.toLowerCase()    === this.nombre.toLowerCase() &&
        existente.apellidos.toLowerCase() === this.apellidos.toLowerCase();

      if (mismoNombre) {
        // Es la misma persona — vinculamos automáticamente sin aviso
        this.personaSeleccionada = existente;
        this.alertaDuplicado     = null;
      } else {
        // Teléfono de otra persona distinta
        this.alertaDuplicado  = 'telefono_existe';
        this.personaDuplicada = existente;
      }
    } else {
      // Teléfono nuevo — comprobar si el nombre es similar a alguien existente
      const similares = this.personas.buscar(`${this.nombre} ${this.apellidos}`);
      if (similares.length > 0) {
        this.alertaDuplicado  = 'nombre_similar';
        this.personaDuplicada = similares[0];
      } else {
        this.alertaDuplicado = null;
      }
    }
  }

  // ---- Usar persona existente (desde alerta duplicado) ----
  usarPersonaExistente() {
    if (this.personaDuplicada) {
      this.seleccionarSugerencia(this.personaDuplicada);
    }
  }

  // ---- Ignorar alerta y crear persona nueva ----
  ignorarAlerta() {
    this.alertaDuplicado  = null;
    this.personaDuplicada = undefined;
  }

  // ---- Una persona solo puede estar una vez en cada paso ----
  /** Registro que la persona vinculada ya tiene en este paso (activo o de baja), si lo tiene */
  get registroEnElPaso(): Costalero | undefined {
    if (!this.personaSeleccionada || !this.paso) return undefined;
    return this.mock.costaleros.find(c => c.persona_id === this.personaSeleccionada!.id && c.paso_id === this.paso!.id);
  }

  /** Para marcar en las sugerencias a quien ya está en este paso */
  yaEstaEnElPaso(p: Persona): boolean {
    return !!this.paso && this.mock.costaleros.some(c => c.persona_id === p.id && c.paso_id === this.paso!.id);
  }

  numeroTrabajadera(c: Costalero): number | undefined {
    return this.trabajaderas.find(t => t.id === c.trabajadera_id)?.numero;
  }

  // ---- Getters de validación ----
  get nombreInvalido():      boolean { return this.submitted && !this.nombre.trim(); }
  get apellidosInvalido():   boolean { return this.submitted && !this.apellidos.trim(); }
  get trabajaderaInvalida(): boolean { return this.submitted && !this.trabajaderaId; }

  getNombreTrabadadera(id: string): string {
    const t = this.trabajaderas.find(t => t.id === id);
    return t ? `Trabajadera ${t.numero}` : '';
  }

  // ---- Guardar ----
  async guardar() {
    this.submitted = true;
    if (!this.nombre.trim() || !this.apellidos.trim() || !this.trabajaderaId || this.guardando()) return;
    if (this.registroEnElPaso) return; // el aviso ya explica por qué no se puede añadir
    this.guardando.set(true);
    this.errorGuardar.set('');

    try {
      // Persona que ya existe (elegida por autocompletar) o persona nueva
      const origen = this.personaSeleccionada
        ? { personaId: this.personaSeleccionada.id }
        : {
            nueva: {
              nombre:    this.nombre.trim(),
              apellidos: this.apellidos.trim(),
              telefono:  this.telefono.trim(),
              alias:     this.alias.trim() || undefined,
            },
          };

      await this.costalerosRepo.crearCostalero(origen, this.paso!.id, {
        trabajadera_id: this.trabajaderaId,
        calzo_cm:       Math.max(0, Math.round(Number(this.calzo_cm.replace(',', '.')) * 10) / 10) || 0,
        es_aspirante:   this.es_aspirante,
      });
    } catch (e) {
      // 23505 = la base de datos ya tiene a esa persona en este paso
      const yaEsta = (e as { code?: string } | null)?.code === '23505';
      this.errorGuardar.set(yaEsta ? 'Esa persona ya está en este paso.' : MENSAJE_ERROR_GUARDAR);
      this.guardando.set(false);
      return;
    }

    this.guardando.set(false);
    this.router.navigate(['/pasos', this.paso!.id]);
  }
}