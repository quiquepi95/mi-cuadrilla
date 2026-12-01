import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage {
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);

  cargando = false;
  /** Si viene de un fallo al cargar los datos, se explica; si no, queda vacío */
  error = this.route.snapshot.queryParamMap.get('error') === 'datos'
    ? 'Has iniciado sesión, pero no se pudieron cargar tus datos. Comprueba la conexión e inténtalo de nuevo.'
    : '';

  async entrarConGoogle(): Promise<void> {
    this.cargando = true;
    this.error = '';
    try {
      await this.auth.signInWithGoogle();
    } catch {
      this.error = 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.';
      this.cargando = false;
    }
  }
}
