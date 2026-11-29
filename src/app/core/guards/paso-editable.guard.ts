import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MockDataService } from '../services/mock-data.service';

/**
 * Protege las pantallas que modifican un paso (editarlo, añadir costaleros, crear o editar ensayos).
 * El pase de lista no lleva guardia: en un paso histórico se muestra en modo solo lectura. Si el paso es histórico, no se puede entrar (ni escribiendo la dirección a mano):
 * se vuelve a su ficha, que es de solo lectura.
 *
 * Cómo se averigua el paso según la ruta:
 *   pasos/:pasoId/...   -> :pasoId
 *   pasos/:id/...       -> :id
 */
export const pasoEditableGuard: CanActivateFn = route => {
  const mock = inject(MockDataService);
  const router = inject(Router);

  const params = route.paramMap;
  const ruta = route.routeConfig?.path ?? '';
  const pasoId = params.get('pasoId') ?? (ruta.startsWith('pasos/') ? params.get('id') : null);

  const paso = pasoId ? mock.getPaso(pasoId) : undefined;
  if (paso && mock.esHistorico(paso)) return router.createUrlTree(['/pasos', paso.id]);
  return true;
};