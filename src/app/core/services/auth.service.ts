import { Injectable, signal } from '@angular/core';
import { createClient, Session, SupabaseClient, User } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { environment } from '../../../environments/environment';

/**
 * Login con Google a través de Supabase Auth.
 * Usa el flujo PKCE: al volver de Google, la URL trae `?code=...` y supabase-js lo cambia por la sesión.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly supabase: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseKey, {
    auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
  });

  /** Datos de la cuenta de Google con la que se ha iniciado sesión (vacío si no hay sesión). Se actualiza solo. */
  readonly usuario = signal<UsuarioActual | null>(null);

  constructor() {
    // Solo se guarda el usuario: dentro de este aviso no se debe llamar a Supabase
    this.supabase.auth.onAuthStateChange((_evento, session) => {
      this.usuario.set(session ? aUsuario(session.user) : null);
    });
  }
  /** Devuelve la sesión actual (espera a que termine el intercambio del código si venimos de Google). */
  async getSession(): Promise<Session | null> {
    const { data } = await this.supabase.auth.getSession();
    return data.session;
  }

  private accesoRegistrado = false;

  /**
   * Anota en Supabase (tabla interna `capataces`) que el usuario ha abierto la app: actualiza su último acceso.
   * Se hace una vez cada vez que se abre la app. Si falla no se avisa ni se bloquea nada: es solo para nuestro registro.
   */
  async registrarAcceso(): Promise<void> {
    if (this.accesoRegistrado) return;
    this.accesoRegistrado = true;
    const { error } = await this.supabase.rpc('registrar_acceso');
    if (error) this.accesoRegistrado = false; // se reintenta en la siguiente navegación
  }

  async signInWithGoogle(): Promise<void> {
    // En la app nativa Android se usa el esquema propio para que el SO devuelva el control a la app.
    // En el navegador se usa la URL web normal.
    const redirectTo = Capacitor.isNativePlatform()
      ? 'com.micuadrilla.app://login'
      : `${window.location.origin}/login`;

    const { error } = await this.supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw error;
  }

  async signOut(): Promise<void> {
    this.accesoRegistrado = false;
    await this.supabase.auth.signOut();
  }
}

/** Lo que se muestra del usuario en el menú */
export interface UsuarioActual {
  id: string;
  nombre: string;
  email: string;
  avatar?: string;
  iniciales: string;
}

function aUsuario(u: User): UsuarioActual {
  const meta = u.user_metadata ?? {};
  const email = u.email ?? '';
  const nombre = String(meta['full_name'] ?? meta['name'] ?? email.split('@')[0] ?? '').trim();
  const iniciales = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?';
  const avatar = meta['avatar_url'] ?? meta['picture'];
  return { id: u.id, nombre, email, avatar: typeof avatar === 'string' ? avatar : undefined, iniciales };
}