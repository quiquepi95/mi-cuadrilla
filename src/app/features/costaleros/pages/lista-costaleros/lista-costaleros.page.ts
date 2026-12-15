import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';

import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { PersonasService, Persona } from '../../../../core/services/personas.service';
import { normalizar } from '../../../../core/utils/texto';
import { CostalerosRepository } from '../../../../core/services/costaleros.repository';
import { MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { AtrasService } from '../../../../core/services/atras.service';
import { Costalero, Paso } from '../../../../core/models';

interface PersonaConPasos extends Persona {
  pasos: { paso: Paso; costalero: Costalero }[];
}
@Component({
  selector: 'app-lista-costaleros',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule],
  templateUrl: './lista-costaleros.page.html',
  styleUrls: ['./lista-costaleros.page.scss'],
})
export class ListaCostalerosPage implements OnInit, OnDestroy {
  private personasService = inject(PersonasService);
  private mock = inject(MockDataService);
  private atras = inject(AtrasService);
  private costalerosRepo = inject(CostalerosRepository);

  personas: PersonaConPasos[] = [];
  duplicados: Persona[][] = [];
  filtro = '';

  // ---- Asistente de duplicados ----
  revisando = false;
  paso: 'misma' | 'correcta' = 'misma';
  mensaje = '';
  private quitarAtras?: () => void;

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.personas = this.personasService.propias.map(p => {
      // Solo cuentan los pasos en los que la persona está ACTIVA
      const pasos = this.mock.getPasosByPersona(p.id).filter(r => r.costalero.activo);
      return { ...p, pasos };
    }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    this.duplicados = this.personasService.getDuplicados();
  }

  get personasFiltradas(): PersonaConPasos[] {
    let lista = this.personas;

    if (this.filtro.trim().length >= 2) {
      const q = normalizar(this.filtro);
      lista = lista.filter(p =>
        normalizar(`${p.nombre} ${p.apellidos}`).includes(q) ||
        p.telefono.includes(q) ||
        (p.alias ? normalizar(p.alias).includes(q) : false)
      );
    }

    return lista;
  }

  esDuplicado(personaId: string): boolean {
    return this.duplicados.some(g => g.some(p => p.id === personaId));
  }

  getPasosTexto(p: PersonaConPasos): string {
    return p.pasos.map(r => r.paso.nombre).join(', ') || 'Sin pasos asignados';
  }

  // ---- Asistente de duplicados ----

  /** Pareja que se está revisando ahora (con sus pasos). Un grupo de 3 o más se revisa de dos en dos. */
  get grupoActual(): PersonaConPasos[] {
    const pareja = this.personasService.getParejaPendiente() ?? [];
    return pareja
      .map(d => this.personas.find(p => p.id === d.id))
      .filter((p): p is PersonaConPasos => !!p);
  }
  abrirRevision() {
    this.mensaje = '';
    this.paso = 'misma';
    this.revisando = true;
    // El botón atrás del móvil cierra el asistente
    this.quitarAtras?.();
    this.quitarAtras = this.atras.registrar(() => this.cerrarRevision());
  }

  cerrarRevision() {
    this.revisando = false;
    this.quitarAtras?.();
    this.quitarAtras = undefined;
  }

  ngOnDestroy() {
    this.quitarAtras?.();
  }

  /** Mientras se guarda en Supabase se bloquean los botones; si falla, se avisa y se puede reintentar */
  guardando = signal(false);
  errorGuardar = signal('');

  /** Persona pendiente de confirmar borrado */
  confirmandoBorrar = signal<string | null>(null);

  pedirBorrar(id: string, event: Event) {
    event.preventDefault();
    event.stopPropagation();
    this.confirmandoBorrar.set(id);
  }

  cancelarBorrar() {
    this.confirmandoBorrar.set(null);
  }

  async borrarPersona(p: PersonaConPasos) {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');
    try {
      await this.costalerosRepo.eliminarPersona(p.id);
      this.confirmandoBorrar.set(null);
      this.cargar();
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
    } finally {
      this.guardando.set(false);
    }
  }

  /** "No, son personas distintas": se deja de avisar de esta pareja */
  async noSonLaMisma() {
    if (this.guardando()) return;
    const [a, b] = this.grupoActual;
    await this.guardarDecision(() => this.costalerosRepo.descartarPareja(a, b));
  }

  /** "Este es el correcto": la otra ficha de la pareja se junta en esta */
  async elegirCorrecta(correcta: PersonaConPasos) {
    if (this.guardando()) return;
    const sobrante = this.grupoActual.find(p => p.id !== correcta.id);
    const ok = await this.guardarDecision(async () => {
      if (sobrante) await this.costalerosRepo.fusionar(correcta.id, sobrante.id);
    });
    if (ok) this.mensaje = `Listo: ${correcta.nombre} ${correcta.apellidos} ahora es una sola ficha.`;
  }

  /** Ejecuta la decisión; si sale bien pasa a la siguiente pareja, y si no, avisa y se queda en la misma */
  private async guardarDecision(accion: () => Promise<void>): Promise<boolean> {
    this.guardando.set(true);
    this.errorGuardar.set('');
    try {
      await accion();
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      this.guardando.set(false);
      this.cargar(); // por si la memoria se ha vuelto a leer de Supabase
      return false;
    }
    this.guardando.set(false);
    this.siguiente();
    return true;
  }

  private siguiente() {
    this.cargar();
    this.paso = 'misma';
    if (this.duplicados.length === 0) this.cerrarRevision();
  }
}
