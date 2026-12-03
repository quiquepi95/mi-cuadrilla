import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { AuthService } from '../../../../core/services/auth.service';
import { DatosInvitacion, EquipoRepository } from '../../../../core/services/equipo.repository';
import { PasosRepository } from '../../../../core/services/pasos.repository';

type Estado = 'cargando' | 'sin-sesion' | 'confirmar' | 'ya-tiene-acceso' | 'no-valida' | 'error';

/**
 * Pantalla que se abre con el enlace de invitación (/invitacion/:clave).
 *  - Sin sesión: se recuerda la invitación y se pide entrar con Google; al volver se retoma aquí.
 *  - Con sesión: «¿Vas a acceder al paso X? Aceptar / Rechazar». Abrir el enlace no da acceso: solo aceptar.
 */
@Component({
  selector: 'app-invitacion',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './invitacion.page.html',
  styleUrls: ['./invitacion.page.scss'],
})
export class InvitacionPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private equipo = inject(EquipoRepository);
  private pasosRepo = inject(PasosRepository);

  estado = signal<Estado>('cargando');
  datos = signal<DatosInvitacion | null>(null);
  trabajando = signal(false);
  error = signal('');
  private clave = '';

  async ngOnInit() {
    this.clave = this.route.snapshot.paramMap.get('clave') ?? '';

    if (!(await this.auth.getSession())) {
      // Se recuerda la invitación: al volver de Google, la guardia de rutas trae aquí de nuevo
      this.equipo.guardarPendiente(this.clave);
      this.estado.set('sin-sesion');
      return;
    }

    // Con sesión, la invitación ya está en la dirección: no hace falta recordarla
    this.equipo.borrarPendiente();
    try {
      await this.auth.registrarAcceso(); // la ficha de la cuenta tiene que existir para poder unirse a un paso
      const datos = await this.equipo.verInvitacion(this.clave);
      this.datos.set(datos);
      this.estado.set(!datos ? 'no-valida' : datos.ya_tiene_acceso ? 'ya-tiene-acceso' : 'confirmar');
    } catch {
      this.estado.set('error');
    }
  }

  async entrarConGoogle() {
    this.trabajando.set(true);
    this.error.set('');
    try {
      await this.auth.signInWithGoogle();
    } catch {
      this.error.set('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      this.trabajando.set(false);
    }
  }

  async aceptar() {
    if (this.trabajando()) return;
    this.trabajando.set(true);
    this.error.set('');
    try {
      const pasoId = await this.equipo.aceptarInvitacion(this.clave);
      await this.pasosRepo.recargar();
      await this.router.navigate(['/pasos', pasoId]);
    } catch {
      this.error.set('No se pudo aceptar la invitación. Puede que el enlace haya caducado o se haya anulado.');
      this.trabajando.set(false);
    }
  }

  rechazar() {
    this.router.navigate(['/pasos']);
  }

  irAlPaso() {
    const id = this.datos()?.paso_id;
    this.router.navigate(id ? ['/pasos', id] : ['/pasos']);
  }

  irAMisPasos() {
    this.router.navigate(['/pasos']);
  }
}