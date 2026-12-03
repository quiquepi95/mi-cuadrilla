import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import {
  EquipoRepository, InvitacionActiva, MiembroPaso, esErrorEnlaceActivo,
} from '../../../core/services/equipo.repository';
import { PasosRepository } from '../../../core/services/pasos.repository';
import { PermisosAuxiliar, PERMISOS_NINGUNO } from '../../../core/models';

/**
 * Pestaña «Equipo» de la ficha de un paso.
 *  - El capataz dueño: crea el enlace eligiendo los permisos, ve el enlace activo con sus permisos, puede
 *    anularlo, ve a sus auxiliares y puede cambiar sus permisos o quitarlos.
 *  - Un auxiliar: ve que lo es y puede salirse del paso.
 */
@Component({
  selector: 'app-equipo-paso',
  standalone: true,
  imports: [IonicModule, DatePipe],
  template: `
    @if (esDueno) {

      <!-- ============ CREAR ENLACE ============ -->
      @if (!invitacion()) {
        <section class="bloque">
          <h3 class="bloque-titulo"><ion-icon name="link-outline"></ion-icon> Enlace de invitación</h3>
          @if (cargando()) {
            <p class="texto-suave">Cargando…</p>
          } @else {
            <p class="texto-suave">
              No hay ningún enlace activo. Elige qué puede hacer el auxiliar y crea el enlace para mandárselo.
              Solo puede haber un enlace activo a la vez y caduca a los 7 días.
            </p>
            <div class="permisos-form">
              <p class="permisos-titulo">Permisos del auxiliar</p>
              @for (p of LISTA_PERMISOS; track p.clave) {
                <label class="permiso-fila">
                  <input type="checkbox" [checked]="nuevosPermisos()[p.clave]"
                         (change)="toggleNuevoPermiso(p.clave, $any($event.target).checked)" />
                  <span class="permiso-label">{{ p.etiqueta }}</span>
                  <span class="permiso-desc">{{ p.desc }}</span>
                </label>
              }
            </div>
            <div class="acciones">
              <button type="button" class="btn-primary" [disabled]="trabajando() || soloLectura" (click)="crear()">
                <ion-icon name="add-circle-outline"></ion-icon> Crear enlace de invitación
              </button>
            </div>
          }
        </section>

      <!-- ============ ENLACE ACTIVO ============ -->
      } @else {
        <section class="bloque">
          <h3 class="bloque-titulo"><ion-icon name="link-outline"></ion-icon> Enlace de invitación</h3>
          <p class="texto-suave">
            Caduca el <strong>{{ invitacion()!.expira_en | date:'d MMM yyyy, HH:mm' }}</strong>.
            Sirve para varias personas.
          </p>
          <input class="enlace" type="text" readonly [value]="enlace(invitacion()!)"
                 (focus)="$any($event.target).select()" aria-label="Enlace de invitación" />
          <div class="acciones">
            <button type="button" class="btn-primary" (click)="copiar(invitacion()!)">
              <ion-icon name="copy-outline"></ion-icon> {{ copiado() ? 'Copiado' : 'Copiar' }}
            </button>
            <button type="button" class="btn-outline" (click)="compartirWhatsapp(invitacion()!)">
              <ion-icon name="logo-whatsapp"></ion-icon> WhatsApp
            </button>
            <button type="button" class="btn-peligro" [disabled]="trabajando()" (click)="confirmandoAnular.set(true)">
              <ion-icon name="close-circle-outline"></ion-icon> Anular enlace
            </button>
          </div>

          <!-- Permisos del enlace activo (informativos) -->
          <div class="permisos-activos">
            <span class="permisos-titulo">Permisos de este enlace:</span>
            @for (p of LISTA_PERMISOS; track p.clave) {
              <span class="permiso-chip" [class.activo]="invitacion()!.permisos[p.clave]">
                <ion-icon [name]="invitacion()!.permisos[p.clave] ? 'checkmark-circle-outline' : 'ellipse-outline'"></ion-icon>
                {{ p.etiqueta }}
              </span>
            }
          </div>

          @if (confirmandoAnular()) {
            <div class="confirmar">
              <p>¿Anular el enlace? Nadie más podrá usarlo. Quienes ya se han unido siguen dentro.</p>
              <div class="acciones">
                <button type="button" class="btn-peligro-solido" [disabled]="trabajando()" (click)="anular()">Sí, anular</button>
                <button type="button" class="btn-outline" (click)="confirmandoAnular.set(false)">No</button>
              </div>
            </div>
          }
        </section>
      }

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

                  <!-- Permisos actuales del auxiliar -->
                  @if (editandoPermisos() === m.user_id) {
                    <div class="permisos-form permisos-edicion">
                      @for (p of LISTA_PERMISOS; track p.clave) {
                        <label class="permiso-fila">
                          <input type="checkbox"
                                 [checked]="permisosEditando()[p.clave]"
                                 (change)="togglePermisosEditando(p.clave, $any($event.target).checked)" />
                          <span class="permiso-label">{{ p.etiqueta }}</span>
                        </label>
                      }
                      <div class="acciones acciones-compactas">
                        <button type="button" class="btn-primary" [disabled]="trabajando()" (click)="guardarPermisos(m)">
                          <ion-icon name="checkmark-outline"></ion-icon> Guardar
                        </button>
                        <button type="button" class="btn-outline" (click)="cancelarEdicionPermisos()">Cancelar</button>
                      </div>
                    </div>
                  } @else {
                    <div class="permisos-chips">
                      @for (p of LISTA_PERMISOS; track p.clave) {
                        <span class="permiso-chip" [class.activo]="m.permisos[p.clave]">{{ p.etiqueta }}</span>
                      }
                      <button type="button" class="btn-ghost-sm" (click)="editarPermisos(m)">
                        <ion-icon name="pencil-outline"></ion-icon> Cambiar permisos
                      </button>
                    </div>
                  }
                </div>

                @if (confirmandoQuitar() === m.user_id) {
                  <div class="acciones">
                    <button type="button" class="btn-peligro-solido" [disabled]="trabajando()" (click)="quitar(m)">Sí, quitar</button>
                    <button type="button" class="btn-outline" (click)="confirmandoQuitar.set(null)">No</button>
                  </div>
                } @else if (editandoPermisos() !== m.user_id) {
                  <button type="button" class="btn-peligro" [disabled]="trabajando()" (click)="confirmandoQuitar.set(m.user_id)">
                    <ion-icon name="person-remove-outline"></ion-icon> Quitar
                  </button>
                }
              </li>
            }
          </ul>
          <p class="texto-suave">Un auxiliar pierde el acceso al momento. Lo que haya añadido se queda en el paso.</p>
        }
      </section>

    } @else {

      <!-- ============ SOY AUXILIAR ============ -->
      <section class="bloque">
        <h3 class="bloque-titulo"><ion-icon name="people-circle-outline"></ion-icon> Eres auxiliar de este paso</h3>
        <p class="texto-suave">
          El capataz decide qué puedes hacer en este paso. Los datos del paso, pasarlo a histórico e invitar
          a otras personas es cosa del capataz.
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
    .acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .acciones-compactas { margin-top: 6px; }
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
    .btn-ghost-sm {
      background: transparent; border: none; color: var(--mc-text-muted); padding: 4px 6px; font-size: 0.78rem; font-weight: 500;
      &:hover { color: var(--mc-accent); }
    }
    .confirmar {
      margin-top: 12px; padding: 12px; border-radius: 8px; background: var(--mc-danger-subtle); border: 1px solid var(--mc-danger);
      p { margin: 0 0 10px; font-size: 0.84rem; line-height: 1.5; color: var(--mc-text); }
    }
    /* Permisos: formulario de creación y edición */
    .permisos-form {
      margin: 10px 0; padding: 10px 12px; border-radius: 8px;
      background: var(--mc-bg); border: 1px solid var(--mc-border-subtle);
    }
    .permisos-edicion { margin: 8px 0 0; }
    .permisos-titulo { display: block; margin-bottom: 8px; font-size: 0.82rem; font-weight: 600; color: var(--mc-text-secondary); }
    .permiso-fila {
      display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto;
      column-gap: 8px; row-gap: 1px; align-items: start;
      margin-bottom: 8px; cursor: pointer;
      input { margin-top: 3px; accent-color: var(--mc-accent); width: 15px; height: 15px; }
      &:last-child { margin-bottom: 0; }
    }
    .permiso-label { font-size: 0.84rem; font-weight: 600; color: var(--mc-text); }
    .permiso-desc { grid-column: 2; font-size: 0.77rem; color: var(--mc-text-muted); line-height: 1.4; }
    /* Chips de permisos (informativos) */
    .permisos-activos { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
    .permisos-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 6px; }
    .permiso-chip {
      display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 20px;
      font-size: 0.75rem; font-weight: 500;
      background: var(--mc-bg); border: 1px solid var(--mc-border); color: var(--mc-text-muted);
      ion-icon { font-size: 0.85rem; }
      &.activo { background: color-mix(in srgb, var(--mc-accent) 12%, transparent); border-color: var(--mc-accent); color: var(--mc-accent); }
    }
    .permisos-titulo { font-size: 0.78rem; color: var(--mc-text-muted); }
    /* Lista de auxiliares */
    .lista { list-style: none; margin: 0 0 10px; padding: 0; }
    .miembro {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 12px 0; border-bottom: 1px solid var(--mc-border-subtle);
      &:last-child { border-bottom: none; }
    }
    .miembro-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
    .miembro-info .texto-suave { margin: 0; font-size: 0.75rem; }
    .miembro-nombre { font-size: 0.9rem; font-weight: 600; color: var(--mc-text); overflow-wrap: anywhere; }
    .error-guardar { color: var(--mc-danger); font-size: 0.84rem; margin: 8px 0 0; }
  `],
})
export class EquipoPasoComponent implements OnInit {
  private repo = inject(EquipoRepository);
  private pasosRepo = inject(PasosRepository);
  private router = inject(Router);

  @Input({ required: true }) pasoId!: string;
  @Input() pasoNombre = '';
  /** Soy el capataz dueño del paso (si no, soy auxiliar) */
  @Input() esDueno = false;
  /** Paso histórico: no se crean enlaces nuevos */
  @Input() soloLectura = false;

  /** Definición de los permisos disponibles (etiqueta, descripción y clave en PermisosAuxiliar) */
  readonly LISTA_PERMISOS: { clave: keyof PermisosAuxiliar; etiqueta: string; desc: string }[] = [
    { clave: 'costaleros',     etiqueta: 'Costaleros',      desc: 'Añadir costaleros y editar sus datos en este paso.' },
    { clave: 'lista',          etiqueta: 'Pase de lista',   desc: 'Pasar lista de asistencia en los ensayos.' },
    { clave: 'relevos',        etiqueta: 'Relevos',         desc: 'Colocar, sugerir, vaciar y copiar relevos; cambiar el número de relevos.' },
    { clave: 'calles_marchas', etiqueta: 'Calles y marchas',desc: 'Editar las calles de inicio/fin y las marchas de cada relevo.' },
    { clave: 'eventos',        etiqueta: 'Eventos',         desc: 'Crear y editar eventos (ensayos, igualás, retranqueos...).' },
  ];

  cargando = signal(true);
  trabajando = signal(false);
  invitacion = signal<InvitacionActiva | null>(null);
  miembros = signal<MiembroPaso[]>([]);
  error = signal('');
  copiado = signal(false);
  confirmandoAnular = signal(false);
  confirmandoQuitar = signal<string | null>(null);
  confirmandoSalir = signal(false);

  /** Permisos elegidos para el nuevo enlace */
  nuevosPermisos = signal<PermisosAuxiliar>({ ...PERMISOS_NINGUNO });

  /** Auxiliar cuyo panel de permisos está abierto para editar */
  editandoPermisos = signal<string | null>(null);
  /** Copia de trabajo de los permisos que se están editando */
  permisosEditando = signal<PermisosAuxiliar>({ ...PERMISOS_NINGUNO });

  async ngOnInit() {
    if (!this.esDueno) {
      this.cargando.set(false);
      return;
    }
    await this.cargar();
  }

  private async cargar() {
    this.cargando.set(true);
    try {
      const [inv, miembros] = await Promise.all([
        this.repo.invitacionActiva(this.pasoId),
        this.repo.miembros(this.pasoId),
      ]);
      this.invitacion.set(inv);
      this.miembros.set(miembros);
      // Si ya hay auxiliares, los nuevos permisos del enlace se precargan igual que los actuales
      if (miembros.length > 0) {
        this.nuevosPermisos.set({ ...miembros[0].permisos });
      }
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

  toggleNuevoPermiso(clave: keyof PermisosAuxiliar, valor: boolean) {
    this.nuevosPermisos.update(p => ({ ...p, [clave]: valor }));
  }

  editarPermisos(m: MiembroPaso) {
    this.permisosEditando.set({ ...m.permisos });
    this.editandoPermisos.set(m.user_id);
  }

  cancelarEdicionPermisos() {
    this.editandoPermisos.set(null);
  }

  togglePermisosEditando(clave: keyof PermisosAuxiliar, valor: boolean) {
    this.permisosEditando.update(p => ({ ...p, [clave]: valor }));
  }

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
      await this.repo.crearInvitacion(this.pasoId, this.nuevosPermisos());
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

  guardarPermisos(m: MiembroPaso) {
    return this.hacer(async () => {
      const permisos = this.permisosEditando();
      await this.repo.actualizarPermisos(this.pasoId, m.user_id, permisos);
      this.miembros.update(lista => lista.map(x => x.user_id === m.user_id ? { ...x, permisos } : x));
      this.editandoPermisos.set(null);
    }, 'No se pudieron guardar los permisos. Inténtalo de nuevo.');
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
      await this.pasosRepo.recargar();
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
