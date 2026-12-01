import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { PasosRepository } from '../services/pasos.repository';
import { EquipoRepository } from '../services/equipo.repository';

/**
 * Si no hay sesión iniciada, manda a /login.
 * Con sesión, retoma la invitación pendiente (si la hay), anota el acceso y carga los datos del usuario desde Supabase (una vez) antes de enseñar ninguna pantalla,
 * porque las pantallas leen los datos de forma síncrona desde la memoria.
 */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const pasos = inject(PasosRepository);
  const equipo = inject(EquipoRepository);

  if (!(await auth.getSession())) return router.createUrlTree(['/login']);

  // Si se estaba abriendo un enlace de invitación antes de iniciar sesión, se retoma ahí
  const invitacion = equipo.leerPendiente();
  if (invitacion) return router.createUrlTree(['/invitacion', invitacion]);

  // Antes de cargar los datos: la fila del capataz tiene que existir (los pasos cuelgan de ella)
  await auth.registrarAcceso();

  try {
    await pasos.asegurarCargado();
  } catch {
    return router.createUrlTree(['/login'], { queryParams: { error: 'datos' } });
  }
  return true;
};
