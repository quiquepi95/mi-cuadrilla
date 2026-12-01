import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import {
  EquipoRepository, InvitacionActiva, MiembroPaso, esErrorEnlaceActivo,
} from '../../../core/services/equipo.repository';

/**
 * Pestaña «Equipo» de la ficha de un paso.
 *  - El capataz dueño: crea, copia, comparte por WhatsApp y anula el enlace de invitación (solo uno activo a la vez),
 *    y ve a sus auxiliares, con la opción de quitarlos.
 *  - Un auxiliar: ve que lo es y puede salirse del paso.
 */
@Component({
  selector: 'app-equipo-paso',
  standalone: true,
  imports: [IonicModule, DatePipe],
  template: `
    @if (esDueno) {
      <!-- ============ ENLACE DE INVITACIÓN ============ -->
      <section class="bloque">
        <h3 class="bloque-titulo"><ion-icon name="link-outline"></ion-icon> Enlace de invitación</h3>

        @if (cargando()) {
          <p class="texto-suave">Cargando…</p>
        } @else if (invitacion(); as inv) {
          <p class="texto-suave">
            Quien abra este enlace e inicie sesión verá un aviso para unirse al paso como auxiliar.
            Sirve para varias personas y caduca el <strong>{{ inv.expira_en | date:'d MMM yyyy, HH:mm' }}</strong>.
          </p>
          <input class="enlace" type="text" readonly [value]="enlace(inv)" (focus)="$any($event.target).select()"
                 aria-label="Enlace de invitación" />
          <div class="acciones">
            <button type="button" class="btn-primary" (click)="copiar(inv)">
              <ion-icon name="copy-outline"></ion-icon> {{ copiado() ? 'Copiado' : 'Copiar' }}
            </button>
            <button type="button" class="btn-outline" (click)="compartirWhatsapp(inv)">
              <ion-icon name="logo-whatsapp"></ion-icon> WhatsApp
            </button>
            <button type="button" class="btn-peligro" [disabled]="trabajando()" (click)="confirmandoAnular.set(true)">
              <ion-icon name="close-circle-outline"></ion-icon> Anular enlace
            </button>
          </div>
          @if (confirmandoAnular()) {
            <div class="confirmar">
              <p>¿Anular el enlace? Nadie más podrá usarlo. Quienes ya se han unido siguen dentro hasta que los quites.</p>
              <div class="acciones">
                <button type="button" class="btn-peligro-solido" [disabled]="trabajando()" (click)="anular()">Sí, anular</button>
                <button type="button" class="btn-outline" (click)="confirmandoAnular.set(false)">No</button>
              </div>
            </div>
          }
        } @else {
          <p class="texto-suave">
            No hay ningún enlace activo. Crea uno y mándalo a quien quieras que te ayude con este paso.
            Solo puede haber un enlace activo a la vez y caduca a los 7 días.
          </p>
          <div class="acciones">
            <button type="button" class="btn-primary" [disabled]="trabajando() || soloLectura" (click)="crear()">
              <ion-icon name="add-circle-outline"></ion-icon> Crear enlace de invitación
            </button>
          </div>
        }
      </section>

      <!-- ============ AUXILIARES ============ -->
      <section class="bloque">
        <h3 class="bloque-titulo"><ion-icon name="people-circle-outline"></ion-icon> Auxiliares</h3>
        @if (cargando()) {
          <p class="texto-suave">Cargando…</p>
        } @else if (miembros().length === 0) {
          <p class="texto-suave">Todavía no hay auxiliares en este paso.</p>
        } @else {
          <ul class="lista">
            @for (m of miembros(); track m.user_id) {
              <li class="miembro">
                <div class="miembro-info">
                  <span class="miembro-nombre">{{ m.nombre || m.email }}</span>
                  @if (m.nombre && m.email) { <span class="texto-suave">{{ m.email }}</span> }
                  <span class="texto-suave">Desde el {{ m.desde | date:'d MMM yyyy' }}</span>
                </div>
                @if (confirmandoQuitar() === m.user_id) {
                  <div class="acciones">
                    <button type="button" class="btn-peligro-solido" [disabled]="trabajando()" (click)="quitar(m)">Sí, quitar</button>
                    <button type="button" class="btn-outline" (click)="confirmandoQuitar.set(null)">No</button>
                  </div>
                } @else {
                  <button type="button" class="btn-peligro" [disabled]="trabajando()" (click)="confirmandoQuitar.set(m.user_id)">
                    <ion-icon name="person-remove-outline"></ion-icon> Quitar
                  </button>
                }
              </li>
            }
          </ul>
          <p class="texto-suave">Un auxiliar pierde el acceso al momento. Lo que haya añadido (costaleros, asistencias...) se queda en el paso.</p>
        }
      </section>
    } @else {
      <!-- ============ SOY AUXILIAR ============ -->
      <section class="bloque">
        <h3 class="bloque-titulo"><ion-icon name="people-circle-outline"></ion-icon> Eres auxiliar de este paso</h3>
        <p class="texto-suave">
          Puedes añadir costaleros, pasar lista, preparar los relevos y organizar los eventos.
          Los datos del paso, pasarlo a histórico y invitar a otras personas es cosa del capataz.
        </p>
        @if (!confirmandoSalir()) {
          <div class="acciones">
            <button type="button" class="btn-peligro" (click)="confirmandoSalir.set(true)">
              <ion-icon name="exit-outline"></ion-icon> Salir del paso
            </button>
          </div>
        } @else {
          <div class="confirmar">
            <p>¿Salir de <strong>{{ pasoNombre }}</strong>? Dejará de aparecer en tu lista y solo podrás volver con un enlace nuevo del capataz.</p>
            <div class="acciones">
              <button type="button" class="btn-peligro-solido" [disabled]="trabajando()" (click)="salir()">Sí, salir</button>
              <button type="button" class="btn-outline" (click)="confirmandoSalir.set(false)">No</button>
            </div>
          </div>
        }
      </section>
    }

    @if (error()) {
      <p class="error-guardar" role="alert">{{ error() }}</p>
    }
  `,
  styles: [`
    :host { display: block; }
    .bloque {
      margin-bottom: 16px; padding: 16px; border-radius: 12px;
      background: var(--mc-bg-card); border: 1px solid var(--mc-border);
    }
    .bloque-titulo {
      display: flex; align-items: center; gap: 8px; margin: 0 0 10px;
      font-size: 0.95rem; font-weight: 700; color: var(--mc-text);
      ion-icon { font-size: 1.2rem; color: var(--mc-accent); }
    }
    .texto-suave { margin: 0 0 10px; font-size: 0.84rem; line-height: 1.5; color: var(--mc-text-muted); }
    .enlace {
      width: 100%; margin-bottom: 10px; padding: 9px 12px; border-radius: 8px;
      background: var(--mc-bg); border: 1px solid var(--mc-border); color: var(--mc-text-secondary);
      font-family: inherit; font-size: 0.8rem; outline: none;
      &:focus { border-color: var(--mc-accent); }
    }
    .acciones { display: flex; flex-wrap: wrap; gap: 8px; }
    button {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 8px; cursor: pointer;
      font-family: inherit; font-size: 0.82rem; font-weight: 600; border: 1px solid transparent;
      ion-icon { font-size: 1.05rem; }
      &:disabled { opacity: 0.5; cursor: default; }
    }
    .btn-primary { background: var(--mc-accent); color: var(--mc-bg); &:hover:not(:disabled) { background: var(--mc-accent-light); } }
    .btn-outline { background: transparent; color: var(--mc-text); border-color: var(--mc-border); &:hover:not(:disabled) { border-color: var(--mc-accent); color: var(--mc-accent); } }
    .btn-peligro { background: transparent; color: var(--mc-danger); border-color: var(--mc-danger); &:hover:not(:disabled) { background: var(--mc-danger-subtle); } }
    .btn-peligro-solido { background: var(--mc-danger); color: #fff; }
    .confirmar {
      margin-top: 12px; padding: 12px; border-radius: 8px; background: var(--mc-danger-subtle); border: 1px solid var(--mc-danger);
      p { margin: 0 0 10px; font-size: 0.84rem; line-height: 1.5; color: var(--mc-text); }
    }
    .lista { list-style: none; margin: 0 0 10px; padding: 0; }
    .miembro {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 10px 0; border-bottom: 1px solid var(--mc-border-subtle);
      &:last-child { border-bottom: none; }
    }
    .miembro-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .miembro-info .texto-suave { margin: 0; font-size: 0.75rem; }
    .miembro-nombre { font-size: 0.9rem; font-weight: 600; color: var(--mc-text); overflow-wrap: anywhere; }
  `],
})
export class EquipoPasoComponent implements OnInit {
  private repo = inject(EquipoRepository);
  private router = inject(Router);

  @Input({ required: true }) pasoId!: string;
  @Input() pasoNombre = '';
  /** Soy el capataz dueño del paso (si no, soy auxiliar) */
  @Input() esDueno = false;
  /** Paso histórico: no se crean enlaces nuevos */
  @Input() soloLectura = false;

  cargando = signal(true);
  trabajando = signal(false);
  invitacion = signal<InvitacionActiva | null>(null);
  miembros = signal<MiembroPaso[]>([]);
  error = signal('');
  copiado = signal(false);
  confirmandoAnular = signal(false);
  confirmandoQuitar = signal<string | null>(null);
  confirmandoSalir = signal(false);

  async ngOnInit() {
    if (!this.esDueno) {
      this.cargando.set(false);
      return;
    }
    await this.cargar();
  }

  /** Lee el enlace vigente y la lista de auxiliares */
  private async cargar() {
    this.cargando.set(true);
    try {
      const [inv, miembros] = await Promise.all([this.repo.invitacionActiva(this.pasoId), this.repo.miembros(this.pasoId)]);
      this.invitacion.set(inv);
      this.miembros.set(miembros);
      this.error.set('');
    } catch {
      this.error.set('No se pudo cargar el equipo. Comprueba la conexión e inténtalo de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }

  enlace(inv: InvitacionActiva): string {
    return this.repo.enlace(inv.token);
  }

  /** Ejecuta una acción mostrando un único aviso si falla */
  private async hacer(accion: () => Promise<void>, mensajeError: string) {
    if (this.trabajando()) return;
    this.trabajando.set(true);
    this.error.set('');
    try {
      await accion();
    } catch (e) {
      this.error.set(esErrorEnlaceActivo(e) ? 'Ya hay un enlace activo. Anúlalo antes de crear otro.' : mensajeError);
    } finally {
      this.trabajando.set(false);
    }
  }

  crear() {
    return this.hacer(async () => {
      await this.repo.crearInvitacion(this.pasoId);
      this.invitacion.set(await this.repo.invitacionActiva(this.pasoId));
    }, 'No se pudo crear el enlace. Comprueba la conexión e inténtalo de nuevo.');
  }

  anular() {
    return this.hacer(async () => {
      await this.repo.anularInvitacion(this.pasoId);
      this.invitacion.set(null);
      this.confirmandoAnular.set(false);
    }, 'No se pudo anular el enlace. Inténtalo de nuevo.');
  }

  quitar(m: MiembroPaso) {
    return this.hacer(async () => {
      await this.repo.quitarAuxiliar(this.pasoId, m.user_id);
      this.miembros.set(this.miembros().filter(x => x.user_id !== m.user_id));
      this.confirmandoQuitar.set(null);
    }, 'No se pudo quitar al auxiliar. Inténtalo de nuevo.');
  }

  salir() {
    return this.hacer(async () => {
      await this.repo.salirDelPaso(this.pasoId);
      await this.router.navigate(['/pasos']);
    }, 'No se pudo salir del paso. Inténtalo de nuevo.');
  }

  async copiar(inv: InvitacionActiva) {
    try {
      await navigator.clipboard.writeText(this.enlace(inv));
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      this.error.set('No se pudo copiar. Selecciona el enlace y cópialo a mano.');
    }
  }

  compartirWhatsapp(inv: InvitacionActiva) {
    const texto = `Te invito a ayudarme con el paso «${this.pasoNombre}» en Mi Cuadrilla. Abre este enlace para unirte: ${this.enlace(inv)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank');
  }
}
