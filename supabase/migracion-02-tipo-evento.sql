-- ============================================================
-- Migración 02 · Tipo de evento en «ensayos»
-- ============================================================
-- Para la base de datos que YA tiene el esquema ejecutado.
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema.
-- Qué hace: añade la columna «tipo» a «ensayos» (en la app se llaman «eventos»):
--   'ensayo' (por defecto) = se pasa lista y cuenta en las estadísticas y en el reparto de relevos.
--   'otros'                = igualá, convivencia, retranqueo...: solo marca la fecha, sin lista ni estadísticas.
-- Los ensayos que ya existen quedan como 'ensayo'.
-- ============================================================

alter table public.ensayos
  add column if not exists tipo text not null default 'ensayo';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ensayos_tipo_ck') then
    alter table public.ensayos
      add constraint ensayos_tipo_ck check (tipo in ('ensayo', 'otros'));
  end if;
end $$;

-- Comprobación (opcional): select tipo, count(*) from public.ensayos group by tipo;