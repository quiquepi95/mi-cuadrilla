import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonicModule } from '@ionic/angular/lazy';

import { AuthService } from '../../../../core/services/auth.service';
import { PasosRepository } from '../../../../core/services/pasos.repository';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { APP_VERSION } from '../../../../core/constants/version';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [IonicModule, VolverFijoComponent],
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
})
export class PerfilPage {
  auth = inject(AuthService);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);
  private pasosRepo = inject(PasosRepository);

  version = APP_VERSION;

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
            await this.pasosRepo.guardarPendiente().catch(() => undefined);
            await this.auth.signOut();
            await this.router.navigateByUrl('/login');
          },
        },
      ],
    });
    await alerta.present();
  }
}
