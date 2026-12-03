import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { PermisosAuxiliar, PERMISOS_NINGUNO } from '../models';
import { environment } from '../../../environments/environment';

/**
 * Equipo de un paso: invitaciones por enlace, auxiliares y permisos
 * (tablas `invitaciones` y `paso_miembros`, migración 06 y 07).
 *
 * Los permisos son globales al paso: todos los auxiliares del mismo paso tienen los mismos.
 * La estructura de `paso_miembros` guarda los permisos por fila (por auxiliar), lo que permite
 * permisos individuales en el futuro cambiando solo la UI.
 */

/** Enlace de invitación vigente de un paso */
export interface InvitacionActiva {
  token: string;
  expira_en: string;
  permisos: PermisosAuxiliar;
}

/** Un auxiliar del paso (solo lo ve el dueño) */
export interface MiembroPaso {
  user_id: string;
  nombre: string | null;
  email: string | null;
  desde: string;
  permisos: PermisosAuxiliar;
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

/** Convierte un objeto PermisosAuxiliar al JSON que esperan las funciones RPC */
const permisosAJson = (p: PermisosAuxiliar) => ({
  costaleros:     p.costaleros,
  lista:          p.lista,
  relevos:        p.relevos,
  calles_marchas: p.calles_marchas,
  eventos:        p.eventos,
});

/** Construye un PermisosAuxiliar a partir de una fila de la BD (claves con prefijo perm_) */
const permisosDeFilaBd = (row: Record<string, unknown>): PermisosAuxiliar => ({
  costaleros:     !!row['perm_costaleros'],
  lista:          !!row['perm_lista'],
  relevos:        !!row['perm_relevos'],
  calles_marchas: !!row['perm_calles_marchas'],
  eventos:        !!row['perm_eventos'],
});

@Injectable({ providedIn: 'root' })
export class EquipoRepository {
  private auth = inject(AuthService);

  /** Dirección completa del enlace de una invitación */
  enlace(token: string): string {
    const base = (environment.urlPublica || window.location.origin).replace(/\/+$/, '');
    return `${base}/invitacion/${token}`;
  }

  // ---- Lo que hace el dueño ----

  /** El enlace vigente del paso (sin anular y sin caducar), si lo hay */
  async invitacionActiva(pasoId: string): Promise<InvitacionActiva | null> {
    const { data, error } = await this.auth.supabase.from('invitaciones')
      .select('token, expira_en, perm_costaleros, perm_lista, perm_relevos, perm_calles_marchas, perm_eventos')
      .eq('paso_id', pasoId)
      .eq('revocada', false)
      .gt('expira_en', new Date().toISOString())
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const row = data as Record<string, unknown>;
    return {
      token:      row['token'] as string,
      expira_en:  row['expira_en'] as string,
      permisos:   permisosDeFilaBd(row),
    };
  }

  /**
   * Crea el enlace con los permisos indicados.
   * Lanza `enlace_activo` si ya hay uno activo: hay que anularlo antes.
   * Devuelve la clave (token).
   */
  async crearInvitacion(pasoId: string, permisos: PermisosAuxiliar): Promise<string> {
    const { data, error } = await this.auth.supabase.rpc('crear_invitacion', {
      p_paso:     pasoId,
      p_permisos: permisosAJson(permisos),
    });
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
    return (data as Record<string, unknown>[]).map(row => ({
      user_id:  row['user_id'] as string,
      nombre:   (row['nombre'] as string | null) ?? null,
      email:    (row['email'] as string | null) ?? null,
      desde:    row['desde'] as string,
      permisos: permisosDeFilaBd(row),
    }));
  }

  /** El dueño cambia los permisos de un auxiliar en cualquier momento */
  async actualizarPermisos(pasoId: string, userId: string, permisos: PermisosAuxiliar): Promise<void> {
    const { error } = await this.auth.supabase.rpc('actualizar_permisos', {
      p_paso:     pasoId,
      p_user:     userId,
      p_permisos: permisosAJson(permisos),
    });
    if (error) throw error;
  }

  /** El dueño quita a un auxiliar: pierde el acceso al momento */
  async quitarAuxiliar(pasoId: string, userId: string): Promise<void> {
    const { error } = await this.auth.supabase.from('paso_miembros')
      .delete().eq('paso_id', pasoId).eq('user_id', userId);
    if (error) throw error;
  }

  // ---- Lo que hace el auxiliar ----

  /**
   * Lee los permisos propios del auxiliar en un paso.
   * Devuelve PERMISOS_NINGUNO si no es auxiliar (es el dueño o no tiene acceso).
   */
  async misPermisos(pasoId: string): Promise<PermisosAuxiliar> {
    const { data, error } = await this.auth.supabase.rpc('mis_permisos', { p_paso: pasoId });
    if (error) throw error;
    const rows = data as Record<string, unknown>[];
    if (!rows?.length) return { ...PERMISOS_NINGUNO };
    return permisosDeFilaBd(rows[0]);
  }

  /** El auxiliar se sale del paso. Después de llamar a esto, el componente debe llamar a PasosRepository.recargar(). */
  async salirDelPaso(pasoId: string): Promise<void> {
    const yo = (await this.auth.getSession())?.user.id;
    if (!yo) throw new Error('Sin sesión');
    const { error } = await this.auth.supabase.from('paso_miembros')
      .delete().eq('paso_id', pasoId).eq('user_id', yo);
    if (error) throw error;
  }

  // ---- Abrir un enlace ----

  /** Qué paso es (para el aviso «¿Vas a acceder al paso X?»). Devuelve null si el enlace no vale o ha caducado. */
  async verInvitacion(token: string): Promise<DatosInvitacion | null> {
    const { data, error } = await this.auth.supabase.rpc('ver_invitacion', { p_token: token });
    if (error) throw error;
    return (data as DatosInvitacion[])[0] ?? null;
  }

  /** Acepta la invitación. Después de llamar a esto, el componente debe llamar a PasosRepository.recargar(). Devuelve el id del paso. */
  async aceptarInvitacion(token: string): Promise<string> {
    const { data, error } = await this.auth.supabase.rpc('aceptar_invitacion', { p_token: token });
    if (error) throw error;
    return data as string;
  }

  // ---- Invitación pendiente mientras se inicia sesión ----

  /** Al abrir un enlace sin sesión se guarda la clave: al volver de Google se retoma por donde iba */
  guardarPendiente(token: string) {
    try { localStorage.setItem(CLAVE_PENDIENTE, token); } catch { /* sin almacenamiento: habrá que volver a abrir el enlace */ }
  }

  leerPendiente(): string | null {
    try { return localStorage.getItem(CLAVE_PENDIENTE); } catch { return null; }
  }

  borrarPendiente() {
    try { localStorage.removeItem(CLAVE_PENDIENTE); } catch { /* nada */ }
  }
}
