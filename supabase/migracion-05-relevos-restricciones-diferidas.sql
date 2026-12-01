-- ============================================================
-- Migración 05 · Relevos: restricciones diferidas en «asignaciones_relevo»
-- ============================================================
-- Para la base de datos que YA tiene el esquema ejecutado.
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema.
-- Qué hace: hace «diferidas» las dos restricciones de unicidad de los puestos de un relevo (un puesto, una persona;
-- una persona, un puesto). Así la app puede intercambiar dos costaleros de puesto, o recolocar varios, en una sola
-- operación: Postgres comprueba la unicidad al final y no a mitad. Sin esto, intercambiar dos costaleros daría error.
-- No cambia ningún dato.
-- ============================================================

alter table public.asignaciones_relevo
  drop constraint if exists asignaciones_puesto_uq,
  drop constraint if exists asignaciones_costalero_uq;

alter table public.asignaciones_relevo
  add constraint asignaciones_puesto_uq    unique (relevo_id, trabajadera_id, columna) deferrable initially deferred,
  add constraint asignaciones_costalero_uq unique (relevo_id, costalero_id)            deferrable initially deferred;