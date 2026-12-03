import { Component, OnInit, inject, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular/lazy';
import { MockDataService } from '../../../../core/services/mock-data.service';
import { EquipoRepository, MiembroPaso } from '../../../../core/services/equipo.repository';
import { Paso, PermisosAuxiliar } from '../../../../core/models';

/** Un paso al que un auxiliar tiene acceso, con sus permisos. */
interface AccesoPaso {
  paso: Paso;
  permisos: PermisosAuxiliar;
}

/** Un bloque de la lista agrupada: todas las apariciones de un mismo user_id. */
interface AuxiliarAgrupado {
  userId: string;
  nombre: string | null;
  email: string | null;
  /** Pasos donde este auxiliar tiene acceso (en los que el usuario actual es dueño). */
  accesos: AccesoPaso[];
  /** Iniciales para el avatar (máximo 2 caracteres). */
  iniciales: string;
}

const ETIQUETAS_PERMISO: Record<keyof PermisosAuxiliar, string> = {
  costaleros:     'Costaleros',
  lista:          'Pase de lista',
  relevos:        'Relevos',
  calles_marchas: 'Calles y marchas',
  eventos:        'Eventos',
};

@Component({
  selector: 'app-lista-auxiliares',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './lista-auxiliares.page.html',
  styleUrls: ['./lista-auxiliares.page.scss'],
})
export class ListaAuxiliaresPage implements OnInit {
  private mock   = inject(MockDataService);
  private equipo = inject(EquipoRepository);

  cargando   = signal(true);
  error      = signal('');
  auxiliares = signal<AuxiliarAgrupado[]>([]);

  /**
   * Cuando el usuario pulsa "Quitar", guardamos {userId, pasoId} aquí para mostrar
   * la confirmación inline. Si el usuario confirma, ejecutamos la acción. Si cancela,
   * volvemos a null.
   */
  confirmandoQuitar = signal<{ userId: string; pasoId: string } | null>(null);
  quitando = signal(false);

  readonly etiquetasPermiso = ETIQUETAS_PERMISO;

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    this.confirmandoQuitar.set(null);

    try {
      const pasosPropios = this.mock.pasos.filter(p => this.mock.esDueno(p));

      // Carga todos los miembros en paralelo
      const resultados = await Promise.all(
        pasosPropios.map(paso =>
          this.equipo.miembros(paso.id).then(miembros => ({ paso, miembros }))
        )
      );

      // Agrupa por user_id
      const mapa = new Map<string, AuxiliarAgrupado>();
      for (const { paso, miembros } of resultados) {
        for (const m of miembros) {
          if (!mapa.has(m.user_id)) {
            mapa.set(m.user_id, {
              userId:   m.user_id,
              nombre:   m.nombre,
              email:    m.email,
              accesos:  [],
              iniciales: this.calcularIniciales(m.nombre, m.email),
            });
          }
          mapa.get(m.user_id)!.accesos.push({ paso, permisos: m.permisos });
        }
      }

      // Ordena: primero por nombre (nulos al final), luego por email
      const lista = [...mapa.values()].sort((a, b) => {
        const na = a.nombre ?? a.email ?? '';
        const nb = b.nombre ?? b.email ?? '';
        return na.localeCompare(nb, 'es', { sensitivity: 'base' });
      });

      this.auxiliares.set(lista);
    } catch {
      this.error.set('No se pudieron cargar los auxiliares. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }

  /** Activa la confirmación inline para quitar a un auxiliar de un paso. */
  pedirConfirmacion(userId: string, pasoId: string): void {
    this.confirmandoQuitar.set({ userId, pasoId });
  }

  cancelarConfirmacion(): void {
    this.confirmandoQuitar.set(null);
  }

  estaConfirmando(userId: string, pasoId: string): boolean {
    const c = this.confirmandoQuitar();
    return c?.userId === userId && c?.pasoId === pasoId;
  }

  async quitarDePaso(userId: string, pasoId: string): Promise<void> {
    if (this.quitando()) return;
    this.quitando.set(true);
    this.error.set('');
    try {
      await this.equipo.quitarAuxiliar(pasoId, userId);
      await this.cargar();
    } catch {
      this.error.set('No se pudo quitar al auxiliar. Inténtalo de nuevo.');
      this.confirmandoQuitar.set(null);
    } finally {
      this.quitando.set(false);
    }
  }

  /** Devuelve los permisos activos de un PermisosAuxiliar como array de claves. */
  permisosActivos(permisos: PermisosAuxiliar): (keyof PermisosAuxiliar)[] {
    return (Object.keys(permisos) as (keyof PermisosAuxiliar)[]).filter(k => permisos[k]);
  }

  /** Nombre visible preferido: nombre real o email o user_id truncado. */
  nombreVisible(aux: AuxiliarAgrupado): string {
    return aux.nombre || aux.email || aux.userId.slice(0, 8);
  }

  private calcularIniciales(nombre: string | null, email: string | null): string {
    if (nombre) {
      const partes = nombre.trim().split(/\s+/);
      return partes.length >= 2
        ? (partes[0][0] + partes[1][0]).toUpperCase()
        : partes[0].slice(0, 2).toUpperCase();
    }
    if (email) return email[0].toUpperCase();
    return '?';
  }
}
