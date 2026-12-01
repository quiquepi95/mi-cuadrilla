import { Persona } from './personas.service';
import { Costalero } from '../models';

/**
 * Filas de personas, costaleros y duplicados descartados tal y como llegan de Supabase, y su paso al modelo de la app.
 * Va aparte del repositorio para que PasosRepository (que carga todo al entrar) y CostalerosRepository no se importen entre sí.
 */
export interface FilaPersonaDb {
  id: string; owner_id: string; nombre: string; apellidos: string; telefono: string | null; alias: string | null; pasos_externos: number;
}
export interface FilaCostaleroDb {
  id: string; persona_id: string; paso_id: string; trabajadera_id: string; calzo_cm: number | string;
  es_aspirante: boolean; activo: boolean; posicion: number | null; notas: string | null; idate: string; udate: string;
}
export interface FilaDescartadoDb { persona_a: string; persona_b: string; }

export const aPersona = (f: FilaPersonaDb): Persona => ({
  id: f.id,
  owner_id: f.owner_id,
  nombre: f.nombre,
  apellidos: f.apellidos,
  telefono: f.telefono ?? '',
  alias: f.alias ?? undefined,
  pasos_externos: f.pasos_externos,
});

/** El nombre, apellidos y teléfono del costalero salen de su persona (la fuente de verdad) */
export const aCostalero = (f: FilaCostaleroDb, p?: Persona): Costalero => ({
  id: f.id,
  persona_id: f.persona_id,
  paso_id: f.paso_id,
  trabajadera_id: f.trabajadera_id,
  nombre: p?.nombre ?? '',
  apellidos: p?.apellidos ?? '',
  telefono: p?.telefono,
  alias: p?.alias,
  calzo_cm: Number(f.calzo_cm),
  es_aspirante: f.es_aspirante,
  activo: f.activo,
  posicion: f.posicion ?? undefined,
  notas: f.notas ?? undefined,
  created_at: f.idate,
  updated_at: f.udate,
});
