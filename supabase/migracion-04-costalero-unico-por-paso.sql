-- ============================================================
-- Migración 04 · Una persona solo puede estar una vez en cada paso
-- ============================================================
-- Para la base de datos que YA tiene el esquema ejecutado.
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema.
-- Qué hace: añade la restricción unique (persona_id, paso_id) a «costaleros». Una persona que se da de baja
-- sigue teniendo su registro en el paso: se reactiva ese mismo, no se crea otro.
-- Si ya hay personas repetidas en un paso, avisa y NO cambia nada: hay que dejar un solo registro de cada una
-- (por ejemplo, fusionando las fichas desde la app) y volver a ejecutarlo.
-- ============================================================

do $$
begin
  if exists (
    select 1 from public.costaleros group by persona_id, paso_id having count(*) > 1
  ) then
    raise exception 'Hay personas repetidas en un mismo paso. Búscalas con: select persona_id, paso_id, count(*) from public.costaleros group by persona_id, paso_id having count(*) > 1;';
  end if;

  if not exists (select 1 from pg_constraint where conname = 'costaleros_persona_paso_uq') then
    alter table public.costaleros
      add constraint costaleros_persona_paso_uq unique (persona_id, paso_id);
  end if;
end $$;