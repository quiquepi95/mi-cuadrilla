-- ============================================================
-- Migración 03 · Notas en los eventos
-- ============================================================
-- Para la base de datos que YA tiene el esquema ejecutado.
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema.
-- Qué hace: añade la columna «notas» a «ensayos» (los eventos), con hasta 10000 caracteres,
-- para guardar por ejemplo el texto de una charla en la igualá.
-- ============================================================

alter table public.ensayos
  add column if not exists notas text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ensayos_notas_ck') then
    alter table public.ensayos
      add constraint ensayos_notas_ck check (char_length(notas) <= 10000);
  end if;
end $$;