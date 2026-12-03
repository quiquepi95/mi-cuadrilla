-- ============================================================
-- Migración 07 · Permisos de auxiliares
-- ============================================================
-- Para la base de datos que YA tiene la migración 06 ejecutada.
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema. No cambia ningún dato existente:
-- los auxiliares que ya había empiezan sin ningún permiso activado.
--
-- Qué añade
--  * Cinco columnas boolean en paso_miembros, todas false por defecto:
--      perm_costaleros    – añadir y editar costaleros del paso
--      perm_lista         – pasar lista en los ensayos
--      perm_relevos       – colocar, sugerir, vaciar y copiar relevos; cambiar el nº de relevos
--      perm_calles_marchas– editar calles de inicio/fin y marchas de cada relevo
--      perm_eventos       – crear y editar eventos (ensayos y otros)
--  * crear_invitacion() acepta ahora un segundo parámetro JSON con los permisos iniciales.
--  * nueva función actualizar_permisos() para que el capataz los cambie después.
-- ============================================================


-- ------------------------------------------------------------
-- A. Columnas en paso_miembros
-- ------------------------------------------------------------

alter table public.paso_miembros
  add column if not exists perm_costaleros     boolean not null default false,
  add column if not exists perm_lista          boolean not null default false,
  add column if not exists perm_relevos        boolean not null default false,
  add column if not exists perm_calles_marchas boolean not null default false,
  add column if not exists perm_eventos        boolean not null default false;


-- ------------------------------------------------------------
-- B. Columnas en invitaciones (para guardar los permisos que
--    tendrán los auxiliares que acepten ese enlace)
-- ------------------------------------------------------------

alter table public.invitaciones
  add column if not exists perm_costaleros     boolean not null default false,
  add column if not exists perm_lista          boolean not null default false,
  add column if not exists perm_relevos        boolean not null default false,
  add column if not exists perm_calles_marchas boolean not null default false,
  add column if not exists perm_eventos        boolean not null default false;


-- ------------------------------------------------------------
-- C. Funciones auxiliares de permisos
-- ------------------------------------------------------------

-- ¿Tiene el auxiliar en sesión el permiso indicado en este paso?
-- Solo devuelve true si es auxiliar (no dueño) Y tiene la columna a true.
-- p_permiso: 'costaleros' | 'lista' | 'relevos' | 'calles_marchas' | 'eventos'
create or replace function public.auxiliar_tiene_permiso(p_paso uuid, p_permiso text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_row public.paso_miembros;
begin
  select * into v_row
  from public.paso_miembros
  where paso_id = p_paso and user_id = (select auth.uid());

  if not found then return false; end if;

  return case p_permiso
    when 'costaleros'     then v_row.perm_costaleros
    when 'lista'          then v_row.perm_lista
    when 'relevos'        then v_row.perm_relevos
    when 'calles_marchas' then v_row.perm_calles_marchas
    when 'eventos'        then v_row.perm_eventos
    else false
  end;
end;
$$;
revoke all on function public.auxiliar_tiene_permiso(uuid, text) from public, anon;
grant execute on function public.auxiliar_tiene_permiso(uuid, text) to authenticated;


-- ------------------------------------------------------------
-- D. Actualizar crear_invitacion para que reciba los permisos
-- ------------------------------------------------------------

create or replace function public.crear_invitacion(
  p_paso      uuid,
  p_permisos  jsonb default '{}'::jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if not public.es_dueno_paso(p_paso) then
    raise exception 'Solo el capataz dueño del paso puede invitar' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.invitaciones
    where paso_id = p_paso and not revocada and expira_en > now()
  ) then
    raise exception 'enlace_activo' using errcode = 'P0001';
  end if;

  -- Los que ya habían caducado se dan de baja para dejar sitio al nuevo
  update public.invitaciones set revocada = true where paso_id = p_paso and not revocada;

  insert into public.invitaciones (
    paso_id,
    perm_costaleros, perm_lista, perm_relevos, perm_calles_marchas, perm_eventos
  )
  values (
    p_paso,
    coalesce((p_permisos->>'costaleros')::boolean,     false),
    coalesce((p_permisos->>'lista')::boolean,          false),
    coalesce((p_permisos->>'relevos')::boolean,        false),
    coalesce((p_permisos->>'calles_marchas')::boolean, false),
    coalesce((p_permisos->>'eventos')::boolean,        false)
  )
  returning token into v_token;

  return v_token;
end;
$$;
revoke all on function public.crear_invitacion(uuid, jsonb) from public, anon;
grant execute on function public.crear_invitacion(uuid, jsonb) to authenticated;


-- ------------------------------------------------------------
-- E. Actualizar aceptar_invitacion para copiar los permisos
--    de la invitación a paso_miembros
-- ------------------------------------------------------------

create or replace function public.aceptar_invitacion(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_inv  public.invitaciones;
begin
  if v_uid is null then
    raise exception 'Hay que iniciar sesión' using errcode = '42501';
  end if;

  select * into v_inv
  from public.invitaciones
  where token = p_token and not revocada and expira_en > now();

  if not found then
    raise exception 'enlace_no_valido' using errcode = 'P0001';
  end if;

  -- El dueño no se añade como auxiliar de su propio paso
  if public.es_dueno_paso(v_inv.paso_id) then
    return v_inv.paso_id;
  end if;

  insert into public.paso_miembros (
    paso_id, user_id,
    perm_costaleros, perm_lista, perm_relevos, perm_calles_marchas, perm_eventos
  )
  values (
    v_inv.paso_id, v_uid,
    v_inv.perm_costaleros, v_inv.perm_lista, v_inv.perm_relevos,
    v_inv.perm_calles_marchas, v_inv.perm_eventos
  )
  on conflict (paso_id, user_id) do update set
    perm_costaleros     = excluded.perm_costaleros,
    perm_lista          = excluded.perm_lista,
    perm_relevos        = excluded.perm_relevos,
    perm_calles_marchas = excluded.perm_calles_marchas,
    perm_eventos        = excluded.perm_eventos;

  return v_inv.paso_id;
end;
$$;
revoke all on function public.aceptar_invitacion(text) from public, anon;
grant execute on function public.aceptar_invitacion(text) to authenticated;


-- ------------------------------------------------------------
-- F. Nueva función: actualizar permisos de un auxiliar
--    (solo el dueño del paso puede hacerlo)
-- ------------------------------------------------------------

create or replace function public.actualizar_permisos(
  p_paso    uuid,
  p_user    uuid,
  p_permisos jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_dueno_paso(p_paso) then
    raise exception 'Solo el capataz dueño del paso puede cambiar los permisos' using errcode = '42501';
  end if;

  update public.paso_miembros
  set
    perm_costaleros     = coalesce((p_permisos->>'costaleros')::boolean,     perm_costaleros),
    perm_lista          = coalesce((p_permisos->>'lista')::boolean,          perm_lista),
    perm_relevos        = coalesce((p_permisos->>'relevos')::boolean,        perm_relevos),
    perm_calles_marchas = coalesce((p_permisos->>'calles_marchas')::boolean, perm_calles_marchas),
    perm_eventos        = coalesce((p_permisos->>'eventos')::boolean,        perm_eventos)
  where paso_id = p_paso and user_id = p_user;

  if not found then
    raise exception 'Auxiliar no encontrado en este paso' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.actualizar_permisos(uuid, uuid, jsonb) from public, anon;
grant execute on function public.actualizar_permisos(uuid, uuid, jsonb) to authenticated;


-- ------------------------------------------------------------
-- G. Actualizar miembros_del_paso para devolver los permisos
-- ------------------------------------------------------------

-- Hay que hacer DROP antes porque cambia el tipo de retorno (añade las columnas de permisos)
drop function if exists public.miembros_del_paso(uuid);

create or replace function public.miembros_del_paso(p_paso uuid)
returns table (
  user_id             uuid,
  nombre              text,
  email               text,
  desde               timestamptz,
  perm_costaleros     boolean,
  perm_lista          boolean,
  perm_relevos        boolean,
  perm_calles_marchas boolean,
  perm_eventos        boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.user_id, c.nombre, c.email, m.idate,
    m.perm_costaleros, m.perm_lista, m.perm_relevos, m.perm_calles_marchas, m.perm_eventos
  from public.paso_miembros m
  join public.capataces c on c.id = m.user_id
  where m.paso_id = p_paso and public.es_dueno_paso(p_paso)
  order by m.idate;
$$;
revoke all on function public.miembros_del_paso(uuid) from public, anon;
grant execute on function public.miembros_del_paso(uuid) to authenticated;


-- ------------------------------------------------------------
-- H. Nueva función: leer mis propios permisos en un paso
--    (la llama la app al cargar, para saber qué puede hacer el auxiliar)
-- ------------------------------------------------------------

create or replace function public.mis_permisos(p_paso uuid)
returns table (
  perm_costaleros     boolean,
  perm_lista          boolean,
  perm_relevos        boolean,
  perm_calles_marchas boolean,
  perm_eventos        boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select perm_costaleros, perm_lista, perm_relevos, perm_calles_marchas, perm_eventos
  from public.paso_miembros
  where paso_id = p_paso and user_id = (select auth.uid());
$$;
revoke all on function public.mis_permisos(uuid) from public, anon;
grant execute on function public.mis_permisos(uuid) to authenticated;


-- ------------------------------------------------------------
-- Comprobación (opcional)
-- ------------------------------------------------------------
-- select column_name from information_schema.columns
--  where table_schema = 'public' and table_name = 'paso_miembros'
--  and column_name like 'perm_%';
