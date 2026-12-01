-- ============================================================
-- Migración 01 · Tabla «capataces» (lista interna de usuarios y último acceso)
-- ============================================================
-- Para la base de datos que YA tiene el esquema ejecutado (supabase/schema.sql antiguo).
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema.
-- Qué hace:
--   1. Crea la tabla «capataces» (nadie la ve desde la app) y la rellena con los usuarios que ya existen.
--   2. Crea un trigger que añade a cada usuario nuevo y la función registrar_acceso() que usa la app.
--   3. Hace que owner_id de personas, pasos y duplicados_descartados apunte a «capataces» (clave foránea).
--      Si se borra un capataz, se borran también sus datos.
-- ============================================================

create table if not exists public.capataces (
  id             uuid primary key references auth.users(id) on delete cascade,
  email          text,
  nombre         text,
  avatar_url     text,
  ultimo_acceso  timestamptz not null default now(),
  idate          timestamptz not null default now(),
  udate          timestamptz not null default now()
);
create unique index if not exists capataces_email_uq on public.capataces (lower(email));

alter table public.capataces enable row level security;   -- sin políticas: nadie la toca desde la API
revoke all on public.capataces from anon, authenticated;

-- Usuarios que ya existen
insert into public.capataces (id, email, nombre, avatar_url, ultimo_acceso)
select u.id, u.email,
       coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'),
       coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture'),
       coalesce(u.last_sign_in_at, now())
from auth.users u
on conflict (id) do nothing;

create or replace function public.alta_capataz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.capataces (id, email, nombre, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists capataz_alta on auth.users;
create trigger capataz_alta after insert on auth.users
  for each row execute function public.alta_capataz();

create or replace function public.registrar_acceso()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.capataces (id, email, nombre, avatar_url)
  select u.id, u.email,
         coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'),
         coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')
  from auth.users u
  where u.id = (select auth.uid())
  on conflict (id) do update
    set ultimo_acceso = now(),
        udate         = now(),
        email         = excluded.email,
        nombre        = excluded.nombre,
        avatar_url    = excluded.avatar_url;
$$;
revoke all on function public.registrar_acceso() from public, anon;
grant execute on function public.registrar_acceso() to authenticated;

-- Claves foráneas de owner_id
do $$
declare
  t text;
begin
  foreach t in array array['personas', 'pasos', 'duplicados_descartados'] loop
    if not exists (select 1 from pg_constraint where conname = t || '_owner_fk') then
      execute format(
        'alter table public.%I add constraint %I foreign key (owner_id) references public.capataces(id) on delete cascade',
        t, t || '_owner_fk');
    end if;
  end loop;
end $$;

-- Comprobación (opcional): debe salir una fila por cada usuario que haya entrado
-- select id, email, nombre, ultimo_acceso from public.capataces order by ultimo_acceso desc;