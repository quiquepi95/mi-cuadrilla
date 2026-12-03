import { Injectable, inject } from '@angular/core';
import { Paso, Trabajadera, Costalero, Ensayo, Asistencia, PermisosAuxiliar, PERMISOS_NINGUNO } from '../models';
import { PersonasService } from './personas.service';
import { hoyLocal } from '../utils/fechas';
import { COSTALEROS_PRUEBA_RELEVOS, ENSAYOS_PRUEBA_RELEVOS, generarAsistenciasPrueba } from './datos-prueba-relevos';
import {
  PID_ANTONIO, PID_MANUEL, PID_FRANCISCO, PID_JOSE, PID_ENRIQUE,
  PID_CARLOS, PID_MIGUEL, PID_LUIS, PID_GONZALO2,
  PID_RAFAEL, PID_DAVID, PID_JAVIER,
  PID_PABLO, PID_SERGIO, PID_JORGE,
  PID_ALBERTO, PID_RAMON, PID_TOMAS,
  PID_ANDRES, PID_VICTOR,
  PID_FERNANDO, PID_IVAN, PID_OSCAR, PID_FELIX,
  PID_PEDRO, PID_RUBEN, PID_MARIO,
  PID_HECTOR, PID_DANIEL, PID_ALEJANDRO,
  PID_NACHO, PID_GERMAN,
  PID_MARCOS, PID_RAUL, PID_EMILIO,
  PID_IGNACIO, PID_GONZALO, PID_ANTONIO_DUP, PID_ANTONIO_DUP2, PID_ANDRES_DUP,
} from './personas.service';

// ============================================================
// Datos de prueba EXTRA para probar la pantalla "Ensayos":
// ensayos pasados (con y sin lista), uno cancelado y uno de HOY.
// Se quitarán al conectar Supabase.
// ============================================================
const ENSAYOS_PRUEBA_EXTRA: Ensayo[] = [
  { id: 'e12', paso_id: '1', fecha: '2026-10-15', descripcion: 'Ensayo de costal',       lugar: 'Nave de la hermandad', created_at: '', updated_at: '' },
  { id: 'e13', paso_id: '1', fecha: '2026-11-02', descripcion: 'Ensayo de trabajaderas', lugar: 'Nave de la hermandad', created_at: '', updated_at: '' },
  { id: 'e14', paso_id: '2', fecha: '2026-10-28', descripcion: 'Ensayo de igualá',       lugar: 'Casa de hermandad',    cancelado: true, motivo_cancelacion: 'Lluvia', created_at: '', updated_at: '' },
  { id: 'e15', paso_id: '3', fecha: '2026-11-05', descripcion: 'Ensayo de presentación', lugar: 'Basílica del Gran Poder', created_at: '', updated_at: '' },
  { id: 'e16', paso_id: '2', fecha: hoyLocal(),   descripcion: 'Ensayo de hoy',          lugar: 'Casa de hermandad',    created_at: '', updated_at: '' },
];

const ASISTENCIAS_PRUEBA_EXTRA: Asistencia[] = [
  // Histórico (paso 6, ensayo eh6-1): lista completa, con una ausencia y una justificada
  { id: 'xh1', ensayo_id: 'eh6-1', costalero_id: 'ch6-1', estado: 'presente',    notas: '',            created_at: '' },
  { id: 'xh2', ensayo_id: 'eh6-1', costalero_id: 'ch6-2', estado: 'presente',    notas: '',            created_at: '' },
  { id: 'xh3', ensayo_id: 'eh6-1', costalero_id: 'ch6-3', estado: 'ausente',     notas: 'Sin avisar',  created_at: '' },
  { id: 'xh4', ensayo_id: 'eh6-1', costalero_id: 'ch6-4', estado: 'justificada', notas: 'Viaje',       created_at: '' },
  { id: 'xh5', ensayo_id: 'eh6-1', costalero_id: 'ch6-5', estado: 'presente',    notas: '',            created_at: '' },
  { id: 'xh6', ensayo_id: 'eh6-1', costalero_id: 'ch6-6', estado: 'presente',    notas: '',            created_at: '' },
  // e12 (Cristo, pasado): lista COMPLETA (los 13 costaleros activos marcados)
  { id: 'x5',  ensayo_id: 'e12', costalero_id: 'c3',  estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x6',  ensayo_id: 'e12', costalero_id: 'c4',  estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x7',  ensayo_id: 'e12', costalero_id: 'c6',  estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x8',  ensayo_id: 'e12', costalero_id: 'c7',  estado: 'ausente',     notas: 'Trabajo', created_at: '' },
  { id: 'x9',  ensayo_id: 'e12', costalero_id: 'c9',  estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x10', ensayo_id: 'e12', costalero_id: 'c10', estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x11', ensayo_id: 'e12', costalero_id: 'c11', estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x12', ensayo_id: 'e12', costalero_id: 'c12', estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x13', ensayo_id: 'e12', costalero_id: 'c13', estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x14', ensayo_id: 'e12', costalero_id: 'c14', estado: 'presente',    notas: '',        created_at: '' },
  { id: 'x1', ensayo_id: 'e12', costalero_id: 'c1', estado: 'presente',    notas: '',      created_at: '' },
  { id: 'x2', ensayo_id: 'e12', costalero_id: 'c2', estado: 'presente',    notas: '',      created_at: '' },
  { id: 'x3', ensayo_id: 'e12', costalero_id: 'c5', estado: 'justificada', notas: 'Viaje', created_at: '' },
  { id: 'x4', ensayo_id: 'e12', costalero_id: 'c8', estado: 'ausente',     notas: '',      created_at: '' },
  // e15 (Gran Poder, pasado): lista a medias
  { id: 'y1', ensayo_id: 'e15', costalero_id: 'p-c1', estado: 'presente',  notas: '',      created_at: '' },
  { id: 'y2', ensayo_id: 'e15', costalero_id: 'p-c2', estado: 'ausente',   notas: '',      created_at: '' },
  // e13 (Cristo, pasado) y e14 (cancelado): sin lista a propósito
];

@Injectable({ providedIn: 'root' })
export class MockDataService {

  private personas = inject(PersonasService);

  pasos: Paso[] = [
    { id: '1', nombre: 'Cristo de la Buena Muerte',           descripcion: 'Paso de misterio. Hermandad de los Estudiantes.', owner_id: 'user-1', num_trabajaderas: 10, capacidad_trabajadera: 6, color: '#c9a84c', created_at: '2026-01-01', updated_at: '2026-01-01' },
    { id: '2', nombre: 'Virgen de la Esperanza',              descripcion: 'Paso de palio. La Macarena.',                     owner_id: 'user-1', num_trabajaderas: 7, capacidad_trabajadera: 5, color: '#7b3f9e', created_at: '2026-01-01', updated_at: '2026-01-01' },
    { id: '3', nombre: 'Nuestro Padre Jesús del Gran Poder',  descripcion: 'Paso de misterio. El Gran Poder.',                owner_id: 'user-1', num_trabajaderas: 7, capacidad_trabajadera: 6, color: '#8b0000', created_at: '2026-01-01', updated_at: '2026-01-01' },
    // Pasos de prueba para los relevos
    { id: '4', nombre: 'Cristo del Perdón',                   descripcion: 'Prueba de relevos: 4x3 con 6 costaleros que salen en el segundo relevo.', owner_id: 'user-1', num_trabajaderas: 4, capacidad_trabajadera: 3, color: '#2e7d6b', created_at: '2026-01-01', updated_at: '2026-01-01' },
    { id: '5', nombre: 'Virgen de la Alegría',                descripcion: 'Prueba de relevos: 4x3 con dos cuadrillas completas.',                   owner_id: 'user-1', num_trabajaderas: 4, capacidad_trabajadera: 3, color: '#2a5d9f', created_at: '2026-01-01', updated_at: '2026-01-01' },
    // Pasos históricos de prueba (procesión ya pasada)
    { id: '6', nombre: 'Cristo de las Aguas',                 descripcion: 'Histórico de prueba: 3x3, procesión de 2025.',                           owner_id: 'user-1', num_trabajaderas: 3, capacidad_trabajadera: 3, color: '#3a7ca5', fecha_procesion: '2025-04-03', created_at: '2025-01-10', updated_at: '2025-04-04' },
    { id: '7', nombre: 'Virgen de la Esperanza',              descripcion: 'Histórico de prueba: mismo nombre que un paso actual, procesión de 2025.', owner_id: 'user-1', num_trabajaderas: 3, capacidad_trabajadera: 5, color: '#7b3f9e', fecha_procesion: '2025-04-17', created_at: '2025-01-10', updated_at: '2025-04-18' },  ];

  trabajaderas: Trabajadera[] = [
    // Cristo (paso 1)
    { id: 't1',  paso_id: '1', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 't2',  paso_id: '1', numero: 2, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    { id: 't3',  paso_id: '1', numero: 3, diferencia_altura_cm: 5, created_at: '', updated_at: '' },
    { id: 't4',  paso_id: '1', numero: 4, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    { id: 't5',  paso_id: '1', numero: 5, diferencia_altura_cm: 4, created_at: '', updated_at: '' },
    { id: 't6',  paso_id: '1', numero: 6, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    { id: 't7',  paso_id: '1', numero: 7, diferencia_altura_cm: 1, created_at: '', updated_at: '' },
    { id: 't8',  paso_id: '1', numero: 8, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    { id: 't9',  paso_id: '1', numero: 9, diferencia_altura_cm: 6, created_at: '', updated_at: '' },
    { id: 't10', paso_id: '1', numero: 10, diferencia_altura_cm: 4, created_at: '', updated_at: '' },
    // Esperanza (paso 2)
    { id: 'te1', paso_id: '2', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 'te2', paso_id: '2', numero: 2, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    { id: 'te3', paso_id: '2', numero: 3, diferencia_altura_cm: 6, created_at: '', updated_at: '' },
    { id: 'te4', paso_id: '2', numero: 4, diferencia_altura_cm: 4, created_at: '', updated_at: '' },
    { id: 'te5', paso_id: '2', numero: 5, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    { id: 'te6', paso_id: '2', numero: 6, diferencia_altura_cm: 5, created_at: '', updated_at: '' },
    { id: 'te7', paso_id: '2', numero: 7, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    // Gran Poder (paso 3)
    { id: 'tp1', paso_id: '3', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 'tp2', paso_id: '3', numero: 2, diferencia_altura_cm: 1, created_at: '', updated_at: '' },
    { id: 'tp3', paso_id: '3', numero: 3, diferencia_altura_cm: 4, created_at: '', updated_at: '' },
    { id: 'tp4', paso_id: '3', numero: 4, diferencia_altura_cm: 4, created_at: '', updated_at: '' },
    { id: 'tp5', paso_id: '3', numero: 5, diferencia_altura_cm: 7, created_at: '', updated_at: '' },
    { id: 'tp6', paso_id: '3', numero: 6, diferencia_altura_cm: 5, created_at: '', updated_at: '' },
    { id: 'tp7', paso_id: '3', numero: 7, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    // Paso 4 (4x3)
    { id: 'tq1', paso_id: '4', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 'tq2', paso_id: '4', numero: 2, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    { id: 'tq3', paso_id: '4', numero: 3, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    { id: 'tq4', paso_id: '4', numero: 4, diferencia_altura_cm: 1, created_at: '', updated_at: '' },
    // Paso 5 (4x3)
    { id: 'tc1', paso_id: '5', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 'tc2', paso_id: '5', numero: 2, diferencia_altura_cm: 1, created_at: '', updated_at: '' },
    { id: 'tc3', paso_id: '5', numero: 3, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    { id: 'tc4', paso_id: '5', numero: 4, diferencia_altura_cm: 4, created_at: '', updated_at: '' },
    // Históricos (pasos 6 y 7)
    { id: 'th6-1', paso_id: '6', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 'th6-2', paso_id: '6', numero: 2, diferencia_altura_cm: 2, created_at: '', updated_at: '' },
    { id: 'th6-3', paso_id: '6', numero: 3, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    { id: 'th7-1', paso_id: '7', numero: 1, diferencia_altura_cm: 0, created_at: '', updated_at: '' },
    { id: 'th7-2', paso_id: '7', numero: 2, diferencia_altura_cm: 3, created_at: '', updated_at: '' },
    { id: 'th7-3', paso_id: '7', numero: 3, diferencia_altura_cm: 5, created_at: '', updated_at: '' },
  ];

  costaleros: Costalero[] = [
    // ── CRISTO (paso 1) ─────────────────────────────────────
    { id: 'c1',  persona_id: PID_ANTONIO,   paso_id: '1', trabajadera_id: 't1', nombre: 'Antonio',   apellidos: 'García Pérez',     telefono: '600111222', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'c2',  persona_id: PID_MANUEL,    paso_id: '1', trabajadera_id: 't1', nombre: 'Manuel',    apellidos: 'López Ruiz',       telefono: '600222333', calzo_cm: 0.5, es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'c3',  persona_id: PID_FRANCISCO, paso_id: '1', trabajadera_id: 't1', nombre: 'Francisco', apellidos: 'Martín Gómez',     telefono: '600333444', calzo_cm: 1,   es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'c4',  persona_id: PID_JOSE,      paso_id: '1', trabajadera_id: 't1', nombre: 'José',      apellidos: 'Fernández Torres', telefono: '600444555', calzo_cm: 1.5, es_aspirante: false, activo: true,  posicion: 4, notas: '', created_at: '', updated_at: '' },
    { id: 'c4b', persona_id: PID_ENRIQUE,   paso_id: '1', trabajadera_id: 't1', nombre: 'Enrique',   apellidos: 'Castro Rueda',     telefono: '600444666', calzo_cm: 2,   es_aspirante: true,  activo: false, posicion: 5, notas: 'Aspirante descartado', created_at: '', updated_at: '' },
    { id: 'c5',  persona_id: PID_CARLOS,    paso_id: '1', trabajadera_id: 't2', nombre: 'Carlos',    apellidos: 'Sánchez Vega',     telefono: '600555666', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'c6',  persona_id: PID_MIGUEL,    paso_id: '1', trabajadera_id: 't2', nombre: 'Miguel',    apellidos: 'Jiménez Castro',   telefono: '600666777', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'c7',  persona_id: PID_LUIS,      paso_id: '1', trabajadera_id: 't2', nombre: 'Luis',      apellidos: 'Navarro Gil',      telefono: '600700800', calzo_cm: 1.5, es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'c7b', persona_id: PID_GONZALO2,  paso_id: '1', trabajadera_id: 't2', nombre: 'Gonzalo',   apellidos: 'Aguilar Reina',    telefono: '600700900', calzo_cm: 2,   es_aspirante: true,  activo: false, posicion: 4, notas: 'Baja por lesión', created_at: '', updated_at: '' },
    { id: 'c8',  persona_id: PID_RAFAEL,    paso_id: '1', trabajadera_id: 't3', nombre: 'Rafael',    apellidos: 'Moreno Díaz',      telefono: '600777888', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'c9',  persona_id: PID_DAVID,     paso_id: '1', trabajadera_id: 't3', nombre: 'David',     apellidos: 'Romero Blanco',    telefono: '600888999', calzo_cm: 0.5, es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'c10', persona_id: PID_JAVIER,    paso_id: '1', trabajadera_id: 't3', nombre: 'Javier',    apellidos: 'Castro Reina',     telefono: '600900100', calzo_cm: 2,   es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'c11', persona_id: PID_PABLO,     paso_id: '1', trabajadera_id: 't4', nombre: 'Pablo',     apellidos: 'Alonso Reyes',     telefono: '600999000', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'c12', persona_id: PID_SERGIO,    paso_id: '1', trabajadera_id: 't4', nombre: 'Sergio',    apellidos: 'Vargas Molina',    telefono: '601000111', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'c13', persona_id: PID_JORGE,     paso_id: '1', trabajadera_id: 't4', nombre: 'Jorge',     apellidos: 'Delgado Fuentes',  telefono: '601100222', calzo_cm: 1.5, es_aspirante: false, activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    // Duplicado de prueba: mismo nombre que Andrés Medina Ríos (Esperanza), teléfono distinto
    { id: 'c14', persona_id: PID_ANDRES_DUP, paso_id: '1', trabajadera_id: 't4', nombre: 'Andrés',    apellidos: 'Medina Ríos',      telefono: '611222333', calzo_cm: 2,   es_aspirante: false, activo: true,  posicion: 4, notas: '', created_at: '', updated_at: '' },

    // ── ESPERANZA (paso 2) ───────────────────────────────────
    { id: 'e-c1',  persona_id: PID_MANUEL,   paso_id: '2', trabajadera_id: 'te1', nombre: 'Manuel',   apellidos: 'López Ruiz',     telefono: '600222333', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c2',  persona_id: PID_ALBERTO,  paso_id: '2', trabajadera_id: 'te1', nombre: 'Alberto',  apellidos: 'Reyes Castillo', telefono: '601200333', calzo_cm: 0.5, es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c3',  persona_id: PID_RAMON,    paso_id: '2', trabajadera_id: 'te1', nombre: 'Ramón',    apellidos: 'Herrera Ponce',  telefono: '601300444', calzo_cm: 1.5, es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c3b', persona_id: PID_TOMAS,    paso_id: '2', trabajadera_id: 'te1', nombre: 'Tomás',    apellidos: 'Iglesias Mora',  telefono: '601400555', calzo_cm: 2,   es_aspirante: true,  activo: false, posicion: 4, notas: 'Aspirante descartado', created_at: '', updated_at: '' },
    { id: 'e-c4',  persona_id: PID_CARLOS,   paso_id: '2', trabajadera_id: 'te2', nombre: 'Carlos',   apellidos: 'Sánchez Vega',   telefono: '600555666', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c5',  persona_id: PID_ANDRES,   paso_id: '2', trabajadera_id: 'te2', nombre: 'Andrés',   apellidos: 'Medina Ríos',    telefono: '601500666', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c6',  persona_id: PID_VICTOR,   paso_id: '2', trabajadera_id: 'te2', nombre: 'Víctor',   apellidos: 'Ortega Sola',    telefono: '601600777', calzo_cm: 1.5, es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    // Duplicado de prueba: mismo nombre que Antonio García Pérez (Cristo / Gran Poder), teléfono distinto
    { id: 'e-c6b', persona_id: PID_ANTONIO_DUP, paso_id: '2', trabajadera_id: 'te2', nombre: 'Antonio', apellidos: 'García Pérez', telefono: '600111223', calzo_cm: 2, es_aspirante: false, activo: true, posicion: 4, notas: '', created_at: '', updated_at: '' },
    // Tercera ficha de Antonio Garcia Perez (grupo de 3 de prueba)
    { id: 'e-c7b', persona_id: PID_ANTONIO_DUP2, paso_id: '2', trabajadera_id: 'te3', nombre: 'Antonio', apellidos: 'García Pérez', telefono: '699000111', calzo_cm: 2, es_aspirante: false, activo: true, posicion: 9, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c7',  persona_id: PID_FERNANDO, paso_id: '2', trabajadera_id: 'te3', nombre: 'Fernando', apellidos: 'Blanco Correa',  telefono: '601700888', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c8',  persona_id: PID_IVAN,     paso_id: '2', trabajadera_id: 'te3', nombre: 'Iván',     apellidos: 'Torres Mena',    telefono: '601800999', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c9',  persona_id: PID_OSCAR,    paso_id: '2', trabajadera_id: 'te3', nombre: 'Óscar',    apellidos: 'Ramos Durán',    telefono: '601900000', calzo_cm: 2,   es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'e-c9b', persona_id: PID_FELIX,    paso_id: '2', trabajadera_id: 'te3', nombre: 'Félix',    apellidos: 'Cano Prieto',    telefono: '601900111', calzo_cm: 2.5, es_aspirante: true,  activo: false, posicion: 4, notas: 'Baja voluntaria', created_at: '', updated_at: '' },

    // ── GRAN PODER (paso 3) ──────────────────────────────────
    { id: 'p-c1',  persona_id: PID_ANTONIO,   paso_id: '3', trabajadera_id: 'tp1', nombre: 'Antonio',   apellidos: 'García Pérez',   telefono: '600111222', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c2',  persona_id: PID_PEDRO,     paso_id: '3', trabajadera_id: 'tp1', nombre: 'Pedro',     apellidos: 'Vega Campos',    telefono: '602000111', calzo_cm: 0.5, es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c3',  persona_id: PID_RUBEN,     paso_id: '3', trabajadera_id: 'tp1', nombre: 'Rubén',     apellidos: 'Santana Plata',  telefono: '602100222', calzo_cm: 1,   es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c3b', persona_id: PID_MARIO,     paso_id: '3', trabajadera_id: 'tp1', nombre: 'Mario',     apellidos: 'Cano Espejo',    telefono: '602200333', calzo_cm: 1.5, es_aspirante: true,  activo: false, posicion: 4, notas: 'Aspirante descartado', created_at: '', updated_at: '' },
    { id: 'p-c4',  persona_id: PID_HECTOR,    paso_id: '3', trabajadera_id: 'tp2', nombre: 'Héctor',    apellidos: 'Luna Parejo',    telefono: '602300444', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c5',  persona_id: PID_DANIEL,    paso_id: '3', trabajadera_id: 'tp2', nombre: 'Daniel',    apellidos: 'Perea Montoya',  telefono: '602400555', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c6',  persona_id: PID_ALEJANDRO, paso_id: '3', trabajadera_id: 'tp2', nombre: 'Alejandro', apellidos: 'Serrano Baena',  telefono: '602500666', calzo_cm: 1.5, es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c7',  persona_id: PID_RAFAEL,    paso_id: '3', trabajadera_id: 'tp3', nombre: 'Rafael',    apellidos: 'Moreno Díaz',    telefono: '600777888', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c8',  persona_id: PID_NACHO,     paso_id: '3', trabajadera_id: 'tp3', nombre: 'Nacho',     apellidos: 'Bermúdez Leiva', telefono: '602600777', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c9',  persona_id: PID_GERMAN,    paso_id: '3', trabajadera_id: 'tp3', nombre: 'Germán',    apellidos: 'Flores Toro',    telefono: '602700888', calzo_cm: 2,   es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c10', persona_id: PID_MARCOS,    paso_id: '3', trabajadera_id: 'tp4', nombre: 'Marcos',    apellidos: 'Gil Aguilar',    telefono: '602800999', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c11', persona_id: PID_RAUL,      paso_id: '3', trabajadera_id: 'tp4', nombre: 'Raúl',      apellidos: 'Prieto Nieto',   telefono: '602900000', calzo_cm: 0.5, es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c12', persona_id: PID_EMILIO,    paso_id: '3', trabajadera_id: 'tp4', nombre: 'Emilio',    apellidos: 'Peña Zapata',    telefono: '603000111', calzo_cm: 1.5, es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c13', persona_id: PID_PABLO,     paso_id: '3', trabajadera_id: 'tp5', nombre: 'Pablo',     apellidos: 'Alonso Reyes',   telefono: '600999000', calzo_cm: 0,   es_aspirante: false, activo: true,  posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c14', persona_id: PID_IGNACIO,   paso_id: '3', trabajadera_id: 'tp5', nombre: 'Ignacio',   apellidos: 'Soto Aranda',    telefono: '603100222', calzo_cm: 1,   es_aspirante: false, activo: true,  posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'p-c15', persona_id: PID_GONZALO,   paso_id: '3', trabajadera_id: 'tp5', nombre: 'Gonzalo',   apellidos: 'Vidal Carmona',  telefono: '603200333', calzo_cm: 2,   es_aspirante: true,  activo: true,  posicion: 3, notas: '', created_at: '', updated_at: '' },

    // ── COSTALEROS DE PRUEBA PARA RELEVOS (Gran Poder, paso 4 y paso 5) ──
    ...COSTALEROS_PRUEBA_RELEVOS,
    // Históricos (pasos 6 y 7)
    { id: 'ch6-1', persona_id: PID_ANTONIO, paso_id: '6', trabajadera_id: 'th6-1', nombre: 'Antonio', apellidos: 'García Pérez', telefono: '', calzo_cm: 0, es_aspirante: false, activo: true, posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'ch6-2', persona_id: PID_MANUEL, paso_id: '6', trabajadera_id: 'th6-1', nombre: 'Manuel', apellidos: 'López Ruiz', telefono: '', calzo_cm: 0.5, es_aspirante: false, activo: true, posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'ch6-3', persona_id: PID_FRANCISCO, paso_id: '6', trabajadera_id: 'th6-2', nombre: 'Francisco', apellidos: '', telefono: '', calzo_cm: 1, es_aspirante: false, activo: true, posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'ch6-4', persona_id: PID_JOSE, paso_id: '6', trabajadera_id: 'th6-2', nombre: 'José', apellidos: '', telefono: '', calzo_cm: 1, es_aspirante: false, activo: true, posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'ch6-5', persona_id: PID_ENRIQUE, paso_id: '6', trabajadera_id: 'th6-3', nombre: 'Enrique', apellidos: '', telefono: '', calzo_cm: 2, es_aspirante: false, activo: true, posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'ch6-6', persona_id: PID_CARLOS, paso_id: '6', trabajadera_id: 'th6-3', nombre: 'Carlos', apellidos: '', telefono: '', calzo_cm: 2, es_aspirante: false, activo: true, posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'ch7-1', persona_id: PID_MIGUEL, paso_id: '7', trabajadera_id: 'th7-1', nombre: 'Miguel', apellidos: '', telefono: '', calzo_cm: 0, es_aspirante: false, activo: true, posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'ch7-2', persona_id: PID_LUIS, paso_id: '7', trabajadera_id: 'th7-1', nombre: 'Luis', apellidos: '', telefono: '', calzo_cm: 0, es_aspirante: false, activo: true, posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'ch7-3', persona_id: PID_RAFAEL, paso_id: '7', trabajadera_id: 'th7-2', nombre: 'Rafael', apellidos: '', telefono: '', calzo_cm: 1, es_aspirante: false, activo: true, posicion: 1, notas: '', created_at: '', updated_at: '' },
    { id: 'ch7-4', persona_id: PID_DAVID, paso_id: '7', trabajadera_id: 'th7-2', nombre: 'David', apellidos: '', telefono: '', calzo_cm: 1, es_aspirante: false, activo: true, posicion: 2, notas: '', created_at: '', updated_at: '' },
    { id: 'ch7-5', persona_id: PID_JAVIER, paso_id: '7', trabajadera_id: 'th7-3', nombre: 'Javier', apellidos: '', telefono: '', calzo_cm: 2, es_aspirante: false, activo: true, posicion: 1, notas: '', created_at: '', updated_at: '' },
  ];

  ensayos: Ensayo[] = [
    ...ENSAYOS_PRUEBA_EXTRA,
    { id: 'eh6-1', paso_id: '6', fecha: '2025-02-12', descripcion: 'Ensayo de trabajaderas', lugar: 'Nave de la hermandad', created_at: '', updated_at: '' },
    { id: 'eh6-2', paso_id: '6', fecha: '2025-03-12', descripcion: 'Ensayo general',        lugar: 'Calle Feria',          created_at: '', updated_at: '' },
    { id: 'eh7-1', paso_id: '7', fecha: '2025-03-05', descripcion: 'Primer ensayo',         lugar: 'Casa de hermandad',    created_at: '', updated_at: '' },
    ...ENSAYOS_PRUEBA_RELEVOS,
    { id: 'e1',  paso_id: '1', fecha: '2027-02-10', descripcion: 'Primer ensayo de levantá',  lugar: 'Nave de la hermandad',    created_at: '', updated_at: '' },
    { id: 'e2',  paso_id: '1', fecha: '2027-02-17', descripcion: 'Ensayo de chicotá larga',   lugar: 'Nave de la hermandad',    created_at: '', updated_at: '' },
    { id: 'e3',  paso_id: '1', fecha: '2027-02-24', descripcion: 'Ensayo general',             lugar: 'Calle Feria',             created_at: '', updated_at: '' },
    { id: 'e4',  paso_id: '1', fecha: '2027-03-03', descripcion: 'Ensayo con marchas',         lugar: 'Nave de la hermandad',    created_at: '', updated_at: '' },
    { id: 'e5',  paso_id: '2', fecha: '2027-02-08', descripcion: 'Primer ensayo',              lugar: 'Casa de hermandad',       created_at: '', updated_at: '' },
    { id: 'e6',  paso_id: '2', fecha: '2027-02-15', descripcion: 'Ensayo de igualá',           lugar: 'Casa de hermandad',       created_at: '', updated_at: '' },
    { id: 'e7',  paso_id: '2', fecha: '2027-02-22', descripcion: 'Ensayo en calle',            lugar: 'Calle San Luis',          created_at: '', updated_at: '' },
    { id: 'e8',  paso_id: '3', fecha: '2027-02-06', descripcion: 'Ensayo de presentación',    lugar: 'Basílica del Gran Poder', created_at: '', updated_at: '' },
    { id: 'e9',  paso_id: '3', fecha: '2027-02-13', descripcion: 'Ensayo de trabajaderas',    lugar: 'Basílica del Gran Poder', created_at: '', updated_at: '' },
    { id: 'e10', paso_id: '3', fecha: '2027-02-20', descripcion: 'Ensayo general nocturno',   lugar: 'Calle Amor de Dios',      created_at: '', updated_at: '' },
    { id: 'e11', paso_id: '3', fecha: '2027-02-27', descripcion: 'Ensayo final antes de SS',  lugar: 'Basílica del Gran Poder', created_at: '', updated_at: '' },
  ];

  asistencias: Asistencia[] = [
    ...ASISTENCIAS_PRUEBA_EXTRA,
    ...generarAsistenciasPrueba(this.costaleros),
    { id: 'a1',  ensayo_id: 'e1', costalero_id: 'c1',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a2',  ensayo_id: 'e1', costalero_id: 'c2',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a3',  ensayo_id: 'e1', costalero_id: 'c3',  estado: 'ausente',     notas: 'Trabajo', created_at: '' },
    { id: 'a4',  ensayo_id: 'e1', costalero_id: 'c4',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a5',  ensayo_id: 'e1', costalero_id: 'c5',  estado: 'justificada', notas: 'Viaje',   created_at: '' },
    { id: 'a6',  ensayo_id: 'e1', costalero_id: 'c6',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a7',  ensayo_id: 'e1', costalero_id: 'c7',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a8',  ensayo_id: 'e1', costalero_id: 'c8',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a9',  ensayo_id: 'e1', costalero_id: 'c9',  estado: 'ausente',     notas: '',        created_at: '' },
    { id: 'a10', ensayo_id: 'e1', costalero_id: 'c10', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a11', ensayo_id: 'e1', costalero_id: 'c11', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a12', ensayo_id: 'e1', costalero_id: 'c12', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'a13', ensayo_id: 'e1', costalero_id: 'c13', estado: 'justificada', notas: 'Médico',  created_at: '' },
    { id: 'b1',  ensayo_id: 'e5', costalero_id: 'e-c1', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'b2',  ensayo_id: 'e5', costalero_id: 'e-c2', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'b3',  ensayo_id: 'e5', costalero_id: 'e-c3', estado: 'ausente',     notas: 'Lesión',  created_at: '' },
    { id: 'b4',  ensayo_id: 'e5', costalero_id: 'e-c4', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'b5',  ensayo_id: 'e5', costalero_id: 'e-c5', estado: 'justificada', notas: 'Trabajo', created_at: '' },
    { id: 'b6',  ensayo_id: 'e5', costalero_id: 'e-c6', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'b7',  ensayo_id: 'e5', costalero_id: 'e-c7', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'b8',  ensayo_id: 'e5', costalero_id: 'e-c8', estado: 'ausente',     notas: '',        created_at: '' },
    { id: 'b9',  ensayo_id: 'e5', costalero_id: 'e-c9', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd1',  ensayo_id: 'e8', costalero_id: 'p-c1',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd2',  ensayo_id: 'e8', costalero_id: 'p-c2',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd3',  ensayo_id: 'e8', costalero_id: 'p-c3',  estado: 'justificada', notas: 'Viaje',   created_at: '' },
    { id: 'd4',  ensayo_id: 'e8', costalero_id: 'p-c4',  estado: 'ausente',     notas: '',        created_at: '' },
    { id: 'd5',  ensayo_id: 'e8', costalero_id: 'p-c5',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd6',  ensayo_id: 'e8', costalero_id: 'p-c6',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd7',  ensayo_id: 'e8', costalero_id: 'p-c7',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd8',  ensayo_id: 'e8', costalero_id: 'p-c8',  estado: 'ausente',     notas: 'Trabajo', created_at: '' },
    { id: 'd9',  ensayo_id: 'e8', costalero_id: 'p-c9',  estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd10', ensayo_id: 'e8', costalero_id: 'p-c10', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd11', ensayo_id: 'e8', costalero_id: 'p-c11', estado: 'justificada', notas: 'Médico',  created_at: '' },
    { id: 'd12', ensayo_id: 'e8', costalero_id: 'p-c12', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd13', ensayo_id: 'e8', costalero_id: 'p-c13', estado: 'presente',    notas: '',        created_at: '' },
    { id: 'd14', ensayo_id: 'e8', costalero_id: 'p-c14', estado: 'ausente',     notas: '',        created_at: '' },
    { id: 'd15', ensayo_id: 'e8', costalero_id: 'p-c15', estado: 'presente',    notas: '',        created_at: '' },
  ];

  constructor() {
    // Los datos de prueba de este archivo ya no se usan: cada capataz empieza con la cuenta vacía y
    // los datos salen de Supabase (pasos y trabajaderas ya; el resto, fase a fase). Se conservan solo como
    // referencia y para volver a probar los relevos con mucha gente.
    this.vaciar();
  }

  /** Id de la cuenta con la sesión iniciada (lo pone PasosRepository al cargar los datos) */
  miId = '';

  /**
   * Permisos del auxiliar por paso_id. Solo se rellena si soy auxiliar (no dueño).
   * Lo carga PasosRepository al entrar. El dueño no necesita este mapa: tiene acceso total.
   */
  permisosAuxiliar = new Map<string, PermisosAuxiliar>();

  /** True si alguno de mis pasos tiene al menos un auxiliar. Lo rellena PasosRepository al cargar. */
  tieneAuxiliares = false;

  /** ¿Soy el capataz dueño de este paso? Si no, soy auxiliar (me han invitado). */
  esDueno(paso: Paso): boolean {
    return paso.owner_id === this.miId;
  }

  /**
   * Permisos del usuario actual en un paso.
   * Si es el dueño, todos los permisos activos. Si es auxiliar, los que le dio el capataz.
   */
  permisosPaso(paso: Paso): PermisosAuxiliar {
    if (this.esDueno(paso)) {
      return { costaleros: true, lista: true, relevos: true, calles_marchas: true, eventos: true };
    }
    return this.permisosAuxiliar.get(paso.id) ?? { ...PERMISOS_NINGUNO };
  }

  /** Vacía todos los datos en memoria (al arrancar y al cerrar sesión) */
  vaciar() {
    this.miId = '';
    this.permisosAuxiliar = new Map();
    this.tieneAuxiliares = false;
    this.pasos = [];
    this.trabajaderas = [];
    this.costaleros = [];
    this.ensayos = [];
    this.asistencias = [];
  }

  // ----------------------------------------------------------
  // MÉTODOS
  // ----------------------------------------------------------

  /**
   * Un paso es histórico cuando su fecha de procesión ya ha pasado o cuando el capataz lo ha pasado a histórico
   * a mano. Sin fecha y sin marcar, sigue vigente.
   */
  esHistorico(paso: Paso): boolean {
    return !!paso.historico_manual || (!!paso.fecha_procesion && paso.fecha_procesion < hoyLocal());
  }

  /** Pasa un paso a histórico a mano. Se puede deshacer con eabrirPaso mientras no pase su fecha de procesión. */
  archivarPaso(id: string) {
    const p = this.getPaso(id);
    if (!p) return;
    p.historico_manual = true;
    p.fecha_historico = hoyLocal();
    p.updated_at = new Date().toISOString();
  }

  /** ¿Se puede reabrir? Solo si es histórico por haberlo marcado a mano y su fecha de procesión no ha pasado. */
  puedeReabrir(paso: Paso): boolean {
    return !!paso.historico_manual && !(paso.fecha_procesion && paso.fecha_procesion < hoyLocal());
  }

  reabrirPaso(id: string) {
    const p = this.getPaso(id);
    if (!p || !this.puedeReabrir(p)) return;
    p.historico_manual = false;
    p.fecha_historico = undefined;
    p.updated_at = new Date().toISOString();
  }

  /**
   * Fecha con la que un paso histórico se ordena y se agrupa por año: la de su procesión si ya pasó;
   * si lo pasó a histórico el capataz antes de la procesión, el día en que lo hizo.
   */
  fechaDeHistorico(paso: Paso): string {
    const f = paso.fecha_procesion;
    if (f && f < hoyLocal()) return f;
    return paso.fecha_historico ?? f ?? '';
  }

  /** Pasos vigentes (los históricos no salen aquí: tienen su propia pantalla) */
  getPasos(): Paso[] { return this.pasos.filter(p => !this.esHistorico(p)); }

  /** Pasos históricos, del más reciente al más antiguo */
  getPasosHistoricos(): Paso[] {
    return this.pasos
      .filter(p => this.esHistorico(p))
      .sort((a, b) => this.fechaDeHistorico(b).localeCompare(this.fechaDeHistorico(a)));
  }

  /**
   * Pasos históricos que coinciden con el texto, sin repetir nombres: si un paso se ha repetido varios años,
   * sale solo el más reciente. Con el texto vacío salen todos (sirve de desplegable). Ignora mayúsculas y tildes.
   */
  buscarPasosHistoricos(texto: string): Paso[] {
    const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const q = norm(texto);
    const vistos = new Set<string>();
    const resultado: Paso[] = [];
    for (const p of this.getPasosHistoricos().filter(x => this.esDueno(x))) { // del más reciente al más antiguo; solo los míos
      const clave = norm(p.nombre);
      if (vistos.has(clave) || (q && !clave.includes(q))) continue;
      vistos.add(clave);
      resultado.push(p);
    }
    return resultado.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  /** Costaleros de los pasos vigentes (los de pasos históricos no cuentan como carga ni como "varios pasos") */
  getCostalerosVigentes(): Costalero[] {
    const ids = new Set(this.getPasos().map(p => p.id));
    return this.costaleros.filter(c => ids.has(c.paso_id));
  }

  /** Ensayos de los pasos vigentes */
  getEnsayosVigentes(): Ensayo[] {
    const ids = new Set(this.getPasos().map(p => p.id));
    return this.ensayos.filter(e => ids.has(e.paso_id));
  }

  getPaso(id: string): Paso | undefined { return this.pasos.find(p => p.id === id); }

  getTrabajaderasByPaso(pasoId: string): Trabajadera[] {
    return this.trabajaderas
      .filter(t => t.paso_id === pasoId)
      .sort((a, b) => a.numero - b.numero);
  }

  getCostalerosByPaso(pasoId: string, soloActivos = true): Costalero[] {
    return this.costaleros
      .filter(c => c.paso_id === pasoId && (!soloActivos || c.activo))
      .map(c => this.conDatosDePersona(c))
      .sort((a, b) => a.calzo_cm !== b.calzo_cm ? a.calzo_cm - b.calzo_cm : a.apellidos.localeCompare(b.apellidos, 'es'));
  }

  getCostalerosByTrabadadera(trabajaderaId: string, soloActivos = true): Costalero[] {
    return this.costaleros
      .filter(c => c.trabajadera_id === trabajaderaId && (!soloActivos || c.activo))
      .map(c => this.conDatosDePersona(c))
      .sort((a, b) => a.calzo_cm !== b.calzo_cm ? a.calzo_cm - b.calzo_cm : a.apellidos.localeCompare(b.apellidos, 'es'));
  }

  /** Registro real (editable) de un costalero en un paso. Úsalo para guardar cambios. */
  getRegistroCostalero(pasoId: string, costaleroId: string): Costalero | undefined {
    return this.costaleros.find(c => c.id === costaleroId && c.paso_id === pasoId);
  }

  /**
   * Devuelve una copia del costalero con nombre, apellidos y teléfono tomados de la PERSONA,
   * que es la fuente de verdad. Así, si se edita la persona en el listado global,
   * el cambio se ve en todos los pasos.
   */
  private conDatosDePersona(c: Costalero): Costalero {
    const p = this.personas.buscarPorId(c.persona_id);
    return p ? { ...c, nombre: p.nombre, apellidos: p.apellidos, telefono: p.telefono, alias: p.alias } : c;
  }

  /** Ensayos de un paso ordenados por fecha (los que no tienen fecha, al final) */
  getEnsayosByPaso(pasoId: string): Ensayo[] {
    return this.ensayos
      .filter(e => e.paso_id === pasoId)
      .sort((a, b) => {
        if (!a.fecha && !b.fecha) return 0;
        if (!a.fecha) return 1;
        if (!b.fecha) return -1;
        return a.fecha.localeCompare(b.fecha);
      });
  }

  getEnsayo(id: string): Ensayo | undefined {
    return this.ensayos.find(e => e.id === id);
  }

  /** Elimina un ensayo y toda la asistencia registrada en él */
  eliminarEnsayo(id: string) {
    this.ensayos = this.ensayos.filter(e => e.id !== id);
    this.asistencias = this.asistencias.filter(a => a.ensayo_id !== id);
  }

  /** Quita la asistencia de un costalero en un ensayo (vuelve a "sin marcar") */
  eliminarAsistencia(ensayoId: string, costaleroId: string) {
    this.asistencias = this.asistencias.filter(a => !(a.ensayo_id === ensayoId && a.costalero_id === costaleroId));
  }

  /** Crea o actualiza la asistencia de un costalero en un ensayo */
  guardarAsistencia(ensayoId: string, costaleroId: string, estado: Asistencia['estado'], notas: string) {
    const existente = this.asistencias.find(a => a.ensayo_id === ensayoId && a.costalero_id === costaleroId);
    if (existente) {
      existente.estado = estado;
      existente.notas = notas;
    } else {
      this.asistencias.push({
        id: `a-${ensayoId}-${costaleroId}`,
        ensayo_id: ensayoId,
        costalero_id: costaleroId,
        estado,
        notas,
        created_at: new Date().toISOString(),
      });
    }
  }

  getAsistenciasByEnsayo(ensayoId: string): Asistencia[] { return this.asistencias.filter(a => a.ensayo_id === ensayoId); }

  getPasosByPersona(personaId: string): { paso: Paso; costalero: Costalero }[] {
    return this.getCostalerosVigentes()
      .filter(c => c.persona_id === personaId)
      .map(c => ({ costalero: c, paso: this.pasos.find(p => p.id === c.paso_id)! }))
      .filter(r => r.paso);
  }

  /**
   * Fusiona dos fichas de la misma persona: nos quedamos con `idMantener` (la correcta) y
   * todo lo de `idEliminar` pasa a ella (pasos y asistencia). Si estaban los dos en el mismo
   * paso, queda un único registro: el de la persona correcta.
   */
  fusionarPersonas(idMantener: string, idEliminar: string) {
    for (const c of this.costaleros.filter(x => x.persona_id === idEliminar)) {
      const yaEsta = this.costaleros.find(x => x.persona_id === idMantener && x.paso_id === c.paso_id);
      if (yaEsta) {
        // La asistencia del registro sobrante se pasa al que se queda (salvo que ya tenga la suya)
        for (const a of this.asistencias.filter(x => x.costalero_id === c.id)) {
          const choca = this.asistencias.some(x => x.costalero_id === yaEsta.id && x.ensayo_id === a.ensayo_id);
          if (!choca) a.costalero_id = yaEsta.id;
        }
        this.asistencias = this.asistencias.filter(a => a.costalero_id !== c.id);
        this.costaleros = this.costaleros.filter(x => x.id !== c.id);
      } else {
        c.persona_id = idMantener;
      }
    }
    this.personas.fusionar(idMantener, idEliminar);
  }

  getResumenAsistencia(ensayoId: string) {
    const a = this.getAsistenciasByEnsayo(ensayoId);
    return { presentes: a.filter(x => x.estado === 'presente').length, ausentes: a.filter(x => x.estado === 'ausente').length, justificadas: a.filter(x => x.estado === 'justificada').length, total: a.length };
  }
}
