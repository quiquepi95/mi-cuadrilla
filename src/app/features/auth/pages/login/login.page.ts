import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** Mientras esperamos el primer evento de auth (puede llegar sesión del ?code= PKCE) */
  iniciando = signal(true);
  cargando = false;
  /** Si viene de un fallo al cargar los datos, se explica; si no, queda vacío */
  error = this.route.snapshot.queryParamMap.get('error') === 'datos'
    ? 'Has iniciado sesión, pero no se pudieron cargar tus datos. Comprueba la conexión e inténtalo de nuevo.'
    : '';

  private unsub?: () => void;

  ngOnInit(): void {
    const { data } = this.auth.supabase.auth.onAuthStateChange((evento, session) => {
      if (session && (evento === 'SIGNED_IN' || evento === 'TOKEN_REFRESHED' || evento === 'INITIAL_SESSION')) {
        this.router.navigate(['/pasos'], { replaceUrl: true });
        return;
      }
      // Sin sesión: ya podemos mostrar el formulario
      this.iniciando.set(false);
    });
    this.unsub = () => data.subscription.unsubscribe();
  }

  ngOnDestroy(): void {
    this.unsub?.();
  }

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
