import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { PasosRepository } from './pasos.repository';
import { environment } from '../../../environments/environment';

/**
 * Equipo de un paso: invitaciones por enlace y auxiliares (tablas `invitaciones` y `paso_miembros`).
 * Las invitaciones se crean, se anulan y se aceptan con funciones de la base de datos (migración 06): la clave del
 * enlace es aleatoria y NO es el id del paso, así que se puede anular sin tocar el paso.
 */

/** Enlace de invitación vigente de un paso */
export interface InvitacionActiva {
  token: string;
  expira_en: string;
}

/** Un auxiliar del paso (solo lo ve el dueño) */
export interface MiembroPaso {
  user_id: string;
  nombre: string | null;
  email: string | null;
  desde: string;
}

/** Lo que se muestra antes de aceptar una invitación */
export interface DatosInvitacion {
  paso_id: string;
  paso_nombre: string;
  hermandad: string | null;
  capataz: string | null;
  ya_tiene_acceso: boolean;
}

/** Dónde se guarda, mientras se inicia sesión, la invitación que se estaba abriendo */
const CLAVE_PENDIENTE = 'invitacion_pendiente';

/** La base de datos avisa con este texto cuando ya hay un enlace activo (solo puede haber uno por paso) */
export const ERROR_ENLACE_ACTIVO = 'enlace_activo';

export const esErrorEnlaceActivo = (e: unknown): boolean =>
  (e as { message?: string } | null)?.message === ERROR_ENLACE_ACTIVO;

@Injectable({ providedIn: 'root' })
export class EquipoRepository {
  private auth = inject(AuthService);
  private pasos = inject(PasosRepository);

  /** Dirección completa del enlace de una invitación */
  enlace(token: string): string {
    const base = (environment.urlPublica || window.location.origin).replace(/\/+$/, '');
    return `${base}/invitacion/${token}`;
  }

  // ---- Lo que hace el dueño ----

  /** El enlace vigente del paso (sin anular y sin caducar), si lo hay */
  async invitacionActiva(pasoId: string): Promise<InvitacionActiva | null> {
    const { data, error } = await this.auth.supabase.from('invitaciones')
      .select('token, expira_en')
      .eq('paso_id', pasoId)
      .eq('revocada', false)
      .gt('expira_en', new Date().toISOString())
      .maybeSingle();
    if (error) throw error;
    return (data as InvitacionActiva | null) ?? null;
  }

  /** Crea el enlace (lanza `enlace_activo` si ya hay uno: hay que anularlo antes). Devuelve la clave. */
  async crearInvitacion(pasoId: string): Promise<string> {
    const { data, error } = await this.auth.supabase.rpc('crear_invitacion', { p_paso: pasoId });
    if (error) throw error;
    return data as string;
  }

  async anularInvitacion(pasoId: string): Promise<void> {
    const { error } = await this.auth.supabase.rpc('anular_invitacion', { p_paso: pasoId });
    if (error) throw error;
  }

  async miembros(pasoId: string): Promise<MiembroPaso[]> {
    const { data, error } = await this.auth.supabase.rpc('miembros_del_paso', { p_paso: pasoId });
    if (error) throw error;
    return data as MiembroPaso[];
  }

  /** El dueño quita a un auxiliar: pierde el acceso al momento */
  async quitarAuxiliar(pasoId: string, userId: string): Promise<void> {
    const { error } = await this.auth.supabase.from('paso_miembros').delete().eq('paso_id', pasoId).eq('user_id', userId);
    if (error) throw error;
  }

  // ---- Lo que hace el auxiliar ----

  /** El auxiliar se sale del paso: desaparece de su lista */
  async salirDelPaso(pasoId: string): Promise<void> {
    const yo = (await this.auth.getSession())?.user.id;
    if (!yo) throw new Error('Sin sesión');
    const { error } = await this.auth.supabase.from('paso_miembros').delete().eq('paso_id', pasoId).eq('user_id', yo);
    if (error) throw error;
    await this.pasos.recargar();
  }

  // ---- Abrir un enlace ----

  /** Qué paso es (para el aviso «¿Vas a acceder al paso X?»). Devuelve null si el enlace no vale o ha caducado. */
  async verInvitacion(token: string): Promise<DatosInvitacion | null> {
    const { data, error } = await this.auth.supabase.rpc('ver_invitacion', { p_token: token });
    if (error) throw error;
    return (data as DatosInvitacion[])[0] ?? null;
  }

  /** Acepta la invitación y carga el paso entre los del usuario. Devuelve el id del paso. */
  async aceptarInvitacion(token: string): Promise<string> {
    const { data, error } = await this.auth.supabase.rpc('aceptar_invitacion', { p_token: token });
    if (error) throw error;
    await this.pasos.recargar();
    return data as string;
  }

  // ---- Invitación pendiente mientras se inicia sesión ----

  /** Al abrir un enlace sin sesión se guarda la clave: al volver de Google se retoma por donde iba */
  guardarPendiente(token: string) {
    try { localStorage.setItem(CLAVE_PENDIENTE, token); } catch { /* sin almacenamiento: se tendrá que volver a abrir el enlace */ }
  }

  leerPendiente(): string | null {
    try { return localStorage.getItem(CLAVE_PENDIENTE); } catch { return null; }
  }

  borrarPendiente() {
    try { localStorage.removeItem(CLAVE_PENDIENTE); } catch { /* nada */ }
  }
}
