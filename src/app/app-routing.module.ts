import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { MainLayoutComponent } from './shared/components/main-layout/main-layout.component';
import { pasoEditableGuard } from './core/guards/paso-editable.guard';
import { authGuard } from './core/guards/auth.guard';

const routes: Routes = [
  // Redirigir raíz a pasos
  { path: '', redirectTo: 'pasos', pathMatch: 'full' },

  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login/login.page').then(m => m.LoginPage),
  },

  // Enlace de invitación a un paso (fuera del layout: se puede abrir sin sesión y pide entrar)
  {
    path: 'invitacion/:clave',
    loadComponent: () => import('./features/auth/pages/invitacion/invitacion.page').then(m => m.InvitacionPage),
  },

  // Layout principal con sidebar
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'pasos',
        loadComponent: () => import('./features/pasos/pages/lista-pasos/lista-pasos.page').then(m => m.ListaPasosPage),
      },
      {
        path: 'pasos/nuevo',
        loadComponent: () => import('./features/pasos/pages/nuevo-paso/nuevo-paso.page').then(m => m.NuevoPasoPage),
      },
      {
        path: 'pasos/:id',
        loadComponent: () => import('./features/pasos/pages/detalle-paso/detalle-paso.page').then(m => m.DetallePasoPage),
      },
      {
        path: 'pasos/:id/copiar',
        loadComponent: () => import('./features/pasos/pages/copiar-paso/copiar-paso.page').then(m => m.CopiarPasoPage),
      },
      {
        path: 'pasos/:id/editar',
        canActivate: [pasoEditableGuard],
        loadComponent: () => import('./features/pasos/pages/editar-paso/editar-paso.page').then(m => m.EditarPasoPage),
      },
      {
        path: 'pasos/:pasoId/ensayos/nuevo',
        canActivate: [pasoEditableGuard],
        loadComponent: () => import('./features/ensayos/pages/formulario-ensayo/formulario-ensayo.page').then(m => m.FormularioEnsayoPage),
      },
      {
        path: 'pasos/:pasoId/ensayos/:id/editar',
        canActivate: [pasoEditableGuard],
        loadComponent: () => import('./features/ensayos/pages/formulario-ensayo/formulario-ensayo.page').then(m => m.FormularioEnsayoPage),
      },
      {
        path: 'historico',
        loadComponent: () => import('./features/pasos/pages/pasos-historicos/pasos-historicos.page').then(m => m.PasosHistoricosPage),
      },
      {
        path: 'ensayos',
        loadComponent: () => import('./features/ensayos/pages/lista-ensayos/lista-ensayos.page').then(m => m.ListaEnsayosPage),
      },
      {
        path: 'ensayos/:id/lista',
        loadComponent: () => import('./features/ensayos/pages/pase-lista/pase-lista.page').then(m => m.PaseListaPage),
      },
      {
        path: 'costaleros',
        loadComponent: () => import('./features/costaleros/pages/lista-costaleros/lista-costaleros.page').then(m => m.ListaCostalerosPage),
      },
      {
        path: 'costaleros/:id/editar',
        loadComponent: () => import('./features/costaleros/pages/editar-costalero/editar-costalero.page').then(m => m.EditarCostaleroPage),
      },
      {
        path: 'pasos/:pasoId/costaleros/nuevo',
        canActivate: [pasoEditableGuard],
        loadComponent: () => import('./features/costaleros/pages/nuevo-costalero/nuevo-costalero.page').then(m => m.NuevoCostaleroPage),
      },
      {
        path: 'pasos/:pasoId/costaleros/:id',
        canActivate: [pasoEditableGuard],
        loadComponent: () => import('./features/costaleros/pages/detalle-costalero/detalle-costalero.page').then(m => m.DetalleCostaleroPage),
      },
      {
        path: 'perfil',
        loadComponent: () => import('./features/auth/pages/perfil/perfil.page').then(m => m.PerfilPage),
      },
      {
        path: 'auxiliares',
        loadComponent: () => import('./features/auxiliares/pages/lista-auxiliares/lista-auxiliares.page').then(m => m.ListaAuxiliaresPage),
      },
    ],
  },

  // Fallback
  { path: '**', redirectTo: 'pasos' },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
