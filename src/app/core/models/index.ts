// ============================================================
// MODELOS DE DOMINIO - Mi Cuadrilla
// ============================================================

// ---- USUARIO / PERFIL ----
export interface UserProfile {
  id: string;               // UUID de Supabase Auth
  email: string;
  display_name: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

// ---- PASO (Proyecto principal) ----
export interface Paso {
  id: string;
  nombre: string;           // Ej: "Cristo de la Buena Muerte"
  descripcion?: string;
  owner_id: string;         // UUID del capataz propietario
  num_trabajaderas: number; // Número total de trabajaderas
  capacidad_trabajadera: number; // Costaleros que caben en cada trabajadera (igual en todas)
  color?: string;           // Color del paso elegido por el capataz (hex)
  historico_manual?: boolean; // El capataz lo ha pasado a histórico a mano (antes de que pase la fecha de procesión)
  fecha_historico?: string;   // Día (ISO) en que se pasó a histórico a mano
  fecha_procesion?: string; // Fecha de la procesión (ISO, opcional)
  created_at: string;
  updated_at: string;
}

// ---- MIEMBRO DEL PASO (capataz owner + auxiliares) ----
export type RolPaso = 'owner' | 'auxiliar';

/** Permisos que el capataz concede a los auxiliares del paso. Todos los auxiliares del paso tienen los mismos. */
export interface PermisosAuxiliar {
  costaleros: boolean;      // añadir y editar costaleros
  lista: boolean;           // pasar lista en ensayos
  relevos: boolean;         // colocar, sugerir, vaciar, copiar; cambiar nº de relevos
  calles_marchas: boolean;  // editar calles de inicio/fin y marchas de cada relevo
  eventos: boolean;         // crear y editar eventos
}

export const PERMISOS_NINGUNO: PermisosAuxiliar = {
  costaleros: false, lista: false, relevos: false, calles_marchas: false, eventos: false,
};

export interface PasoMiembro {
  id: string;
  paso_id: string;
  user_id: string;
  rol: RolPaso;
  created_at: string;
  permisos: PermisosAuxiliar;
  // Relaciones
  user?: UserProfile;
}

// ---- TRABAJADERA ----
export interface Trabajadera {
  id: string;
  paso_id: string;
  numero: number;              // Orden: 1, 2, 3...
  diferencia_altura_cm: number;// 0 para la de referencia (la más alta). Valor introducido manualmente tras la igualá.
  created_at: string;
  updated_at: string;
  // Relaciones
  costaleros?: Costalero[];
}

// ---- COSTALERO ----
export interface Costalero {
  id: string;
  persona_id: string;       // ID de la persona real (puede repetirse en varios pasos en trabajaderas distintas)
  paso_id: string;
  trabajadera_id: string;
  nombre: string;
  apellidos: string;
  telefono?: string;
  alias?: string;           // apodo de la persona (se lee de su ficha)
  calzo_cm: number;         // Decimal permitido (ej: 0.5, 1.5). 0 = el más alto de la trabajadera (referencia)
  es_aspirante: boolean;
  activo: boolean;          // false = dado de baja o aspirante descartado. No cuenta en listados activos pero permanece en histórico
  posicion?: number;        // Posición dentro de la trabajadera (para mapa visual futuro)
  notas?: string;
  created_at: string;
  updated_at: string;
  // Relaciones
  trabajadera?: Trabajadera;
}

// ---- ENSAYO ----
/**
 * Tipo de evento de la agenda de un paso. «ensayo» se pasa lista y cuenta en estadísticas y relevos;
 * «otros» (igualá, convivencia, retranqueo...) solo marca la fecha: ni se pasa lista ni cuenta como ensayo.
 */
export type TipoEvento = 'ensayo' | 'otros';

export interface Ensayo {
  id: string;
  paso_id: string;
  fecha: string;            // ISO date string
  tipo?: TipoEvento;        // vacío = 'ensayo'
  notas?: string;            // notas libres del evento (por ejemplo, el texto de una charla); hasta 10000 caracteres
  descripcion?: string;
  lugar?: string;
  cancelado?: boolean;           // true = ensayo cancelado (lluvia, etc.). No cuenta como próximo ni se pasa lista
  motivo_cancelacion?: string;
  created_at: string;
  updated_at: string;
  // Relaciones
  asistencias?: Asistencia[];
}

// ---- ASISTENCIA ----
export type EstadoAsistencia = 'presente' | 'ausente' | 'justificada';

export interface Asistencia {
  id: string;
  ensayo_id: string;
  costalero_id: string;
  estado: EstadoAsistencia;
  notas?: string;
  created_at: string;
  // Relaciones
  costalero?: Costalero;
}

// ---- RELEVO ----
// Un relevo es una "foto" del paso: quién va en cada puesto de cada trabajadera durante un tramo.
// El nombre no se guarda: el primero es "Salida", el último "Entrada" y los de en medio "Relevo N".
export interface Relevo {
  id: string;
  paso_id: string;
  orden: number;            // 1 = Salida ... N = Entrada
  calle_inicio?: string;    // Calle donde empieza el relevo
  calle_fin?: string;       // Calle donde termina el relevo
  marchas?: string[];       // Marchas que se tocan en este relevo, en orden (pueden ser 3 o 10)
  created_at: string;
  updated_at: string;
}

// Un puesto ocupado en un relevo. Si no hay registro, el puesto está vacío.
export interface AsignacionRelevo {
  id: string;
  relevo_id: string;
  trabajadera_id: string;   // Trabajadera (fila) donde va en ESTE relevo (puede no ser la suya)
  columna: number;          // Puesto dentro de la trabajadera (0, 1, 2...)
  costalero_id: string;     // Nunca puede repetirse dentro del mismo relevo
  nota?: string;            // Ej: "Va con calzo de 2 cm" (útil si va en una trabajadera que no es la suya)
}

// ---- DTOs para formularios ----
export type CreatePasoDto = Omit<Paso, 'id' | 'owner_id' | 'created_at' | 'updated_at'>;
export type UpdatePasoDto = Partial<CreatePasoDto>;

export type CreateCostaleroDto = Omit<Costalero, 'id' | 'created_at' | 'updated_at' | 'trabajadera'>;
export type UpdateCostaleroDto = Partial<CreateCostaleroDto>;

export type CreateEnsayoDto = Omit<Ensayo, 'id' | 'created_at' | 'updated_at' | 'asistencias'>;
export type UpdateEnsayoDto = Partial<CreateEnsayoDto>;

export type CreateTrabajaderaDto = Omit<Trabajadera, 'id' | 'created_at' | 'updated_at' | 'costaleros'>;
export type UpdateTrabajaderaDto = Partial<CreateTrabajaderaDto>;
