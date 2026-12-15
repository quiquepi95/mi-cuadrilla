import { Component, OnInit, signal, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { AlertController, IonicModule } from '@ionic/angular/lazy';

import { ThemeService } from '../../../core/services/theme.service';
import { AuthService } from '../../../core/services/auth.service';
import { PasosRepository } from '../../../core/services/pasos.repository';
import { MockDataService } from '../../../core/services/mock-data.service';
import { APP_VERSION } from '../../../core/constants/version';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterModule, IonicModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent implements OnInit {
  themeService = inject(ThemeService);
  router = inject(Router);
  auth = inject(AuthService);
  mock = inject(MockDataService);
  private pasosRepo = inject(PasosRepository);
  private alertCtrl = inject(AlertController);

  collapsed = signal(false);

  /** Ruta actual. La app no usa zone.js: sin una señal, el menú no se repinta al navegar con el botón atrás */
  private rutaActual = signal(this.router.url);
  version = APP_VERSION;

  navItems: NavItem[] = [
    { label: 'Mis Pasos',    icon: 'flame-outline',       route: '/pasos'       },
    { label: 'Costaleros',   icon: 'people-outline',      route: '/costaleros'  },
    { label: 'Eventos',      icon: 'calendar-outline',    route: '/ensayos'     },
    { label: 'Históricos',   icon: 'time-outline',        route: '/historico'   },
  ];

  readonly itemAuxiliares: NavItem = { label: 'Auxiliares', icon: 'person-add-outline', route: '/auxiliares' };

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.rutaActual.set(this.router.url));
  }

  ngOnInit() {
    this.themeService.init();
  }

  toggle() {
    this.collapsed.update(v => !v);
  }

  recargar() {
    window.location.reload();
  }

  /** Pide confirmación y cierra la sesión de Supabase; después vuelve a la pantalla de login */
  async cerrarSesion() {
    const alerta = await this.alertCtrl.create({
      header: 'Cerrar sesión',
      message: '¿Quieres cerrar la sesión?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Cerrar sesión',
          role: 'confirm',
          handler: async () => {
            // Antes de cerrar la sesión, se guardan los últimos cambios de los relevos que estuvieran a medias
            await this.pasosRepo.guardarPendiente().catch(() => undefined);
            await this.auth.signOut();
            await this.router.navigateByUrl('/login');
          },
        },
      ],
    });
    await alerta.present();
  }

  isActive(route: string): boolean {
    this.rutaActual(); // hace que la plantilla dependa de la ruta
    return this.router.isActive(route, {
      paths: 'subset',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored',
    });
  }
}
