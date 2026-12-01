-- ============================================================
-- Migración 06 · Equipo: auxiliares e invitaciones por enlace
-- ============================================================
-- Para la base de datos que YA tiene el esquema ejecutado (y las migraciones 01 a 05).
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Se puede ejecutar más de una vez sin problema. No cambia ningún dato: las cuentas y los pasos que ya hay
-- siguen funcionando igual (cada capataz sigue viendo solo lo suyo hasta que invite a alguien).
--
-- Qué añade
--  * paso_miembros: quién es auxiliar de qué paso (el dueño del paso sigue siendo pasos.owner_id).
--  * invitaciones: enlaces para invitar a un auxiliar. El enlace lleva una clave larga y aleatoria (token), NO el id
--    del paso. Caduca a los 7 días, se puede anular, y solo puede haber uno activo por paso.
--  * es_mi_paso() pasa a significar «soy el dueño O soy auxiliar». Casi todas las tablas (trabajaderas, eventos,
--    costaleros, relevos, puestos, asistencias) ya usan esa función, así que los auxiliares ven y trabajan todo el paso.
--  * Lo que solo puede el dueño: borrar el paso, pasarlo a histórico y cambiar su nombre, hermandad, color o fecha
--    (un auxiliar sí puede cambiar el nº de trabajaderas y su capacidad). Lo exige un trigger en la base de datos,
--    no solo la app: la clave pública permite llamar a la API sin pasar por la pantalla.
--  * Personas: un auxiliar ve las personas de los costaleros de sus pasos compartidos (nombre, apellidos, teléfono)
--    y puede corregirlas, pero NO el resto del catálogo del dueño. Los costaleros que añade un auxiliar se guardan
--    siempre en el catálogo del dueño del paso (función anadir_costalero).
--  * Funciones para la app: crear_invitacion, anular_invitacion, ver_invitacion, aceptar_invitacion,
--    miembros_del_paso, buscar_personas y anadir_costalero.
-- ============================================================


-- ------------------------------------------------------------
-- A. Tablas
-- ------------------------------------------------------------

-- PASO_MIEMBROS: auxiliares de un paso. El dueño no aparece aquí (es pasos.owner_id).
create table if not exists public.paso_miembros (
  id        uuid primary key default gen_random_uuid(),
  paso_id   uuid not null references public.pasos(id) on delete cascade,        -- paso al que tiene acceso
  user_id   uuid not null references public.capataces(id) on delete cascade,    -- cuenta del auxiliar
  rol       text not null default 'auxiliar' check (rol in ('auxiliar')),
  idate     timestamptz not null default now(),  -- AUDITORÍA: cuándo entró (lo pone el trigger)
  iuser     uuid,                                -- AUDITORÍA: quién la insertó
  udate     timestamptz not null default now(),  -- AUDITORÍA
  uuser     uuid,                                -- AUDITORÍA
  constraint paso_miembros_paso_user_uq unique (paso_id, user_id)
);
create index if not exists paso_miembros_user_idx on public.paso_miembros (user_id);

-- INVITACIONES: enlaces para invitar auxiliares. Solo puede haber uno sin anular por paso.
create table if not exists public.invitaciones (
  id          uuid primary key default gen_random_uuid(),
  paso_id     uuid not null references public.pasos(id) on delete cascade,
  token       text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),  -- clave del enlace (64 caracteres aleatorios)
  creada_por  uuid not null default auth.uid() references public.capataces(id) on delete cascade,
  expira_en   timestamptz not null default now() + interval '7 days',
  revocada    boolean not null default false,    -- true = anulada a mano (o sustituida por una nueva cuando ya había caducado)
  idate       timestamptz not null default now(),
  iuser       uuid,
  udate       timestamptz not null default now(),
  uuser       uuid
);
create unique index if not exists invitaciones_una_sin_anular_por_paso on public.invitaciones (paso_id) where not revocada;

-- Auditoría (la función public.auditoria() ya existe)
do $$
declare t text;
begin
  foreach t in array array['paso_miembros', 'invitaciones'] loop
    if not exists (select 1 from pg_trigger where tgname = 'auditoria' and tgrelid = ('public.' || t)::regclass) then
      execute format(
        'create trigger auditoria before insert or update on public.%I
           for each row execute function public.auditoria()', t);
    end if;
  end loop;
end $$;


-- ------------------------------------------------------------
-- B. Funciones de seguridad
--    (security definer y search_path vacío, como es_mi_paso: solo devuelven un sí/no sobre MI propio usuario)
-- ------------------------------------------------------------

-- ¿Soy el dueño del paso?
create or replace function public.es_dueno_paso(p_paso uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pasos
    where id = p_paso and owner_id = (select auth.uid())
  );
$$;
revoke all on function public.es_dueno_paso(uuid) from public, anon;
grant execute on function public.es_dueno_paso(uuid) to authenticated;

-- ¿Soy auxiliar del paso?
create or replace function public.es_auxiliar_de(p_paso uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.paso_miembros
    where paso_id = p_paso and user_id = (select auth.uid())
  );
$$;
revoke all on function public.es_auxiliar_de(uuid) from public, anon;
grant execute on function public.es_auxiliar_de(uuid) to authenticated;

-- ¿Es mío el paso? Ahora: soy el dueño o soy auxiliar. Todas las tablas que cuelgan de un paso usan esta función.
create or replace function public.es_mi_paso(p_paso uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pasos
    where id = p_paso and owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.paso_miembros
    where paso_id = p_paso and user_id = (select auth.uid())
  );
$$;
revoke all on function public.es_mi_paso(uuid) from public, anon;
grant execute on function public.es_mi_paso(uuid) to authenticated;

-- ¿Puedo ver esta persona? Si es de mi catálogo o es costalero de un paso al que tengo acceso.
create or replace function public.puedo_ver_persona(p_persona uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.personas
    where id = p_persona and owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.costaleros c
    where c.persona_id = p_persona and public.es_mi_paso(c.paso_id)
  );
$$;
revoke all on function public.puedo_ver_persona(uuid) from public, anon;
grant execute on function public.puedo_ver_persona(uuid) to authenticated;

-- ¿La persona es del catálogo del dueño de este paso? (así un costalero siempre cuelga del catálogo del dueño)
create or replace function public.persona_del_dueno_del_paso(p_persona uuid, p_paso uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.personas pe
    join public.pasos pa on pa.owner_id = pe.owner_id
    where pe.id = p_persona and pa.id = p_paso
  );
$$;
revoke all on function public.persona_del_dueno_del_paso(uuid, uuid) from public, anon;
grant execute on function public.persona_del_dueno_del_paso(uuid, uuid) to authenticated;


-- ------------------------------------------------------------
-- C. Reglas de acceso (RLS)
-- ------------------------------------------------------------

alter table public.paso_miembros enable row level security;
alter table public.invitaciones  enable row level security;

-- PASOS: lo ve el dueño y sus auxiliares; lo crea y lo borra solo el dueño; lo modifica el dueño o un auxiliar
-- (un trigger limita qué puede cambiar un auxiliar). Las comprobaciones de «ver» usan la columna directamente para
-- que un insert con «returning» funcione (una función no ve la fila que se está insertando en esa misma sentencia).
drop policy if exists pasos_propios   on public.pasos;
drop policy if exists pasos_ver       on public.pasos;
drop policy if exists pasos_crear     on public.pasos;
drop policy if exists pasos_modificar on public.pasos;
drop policy if exists pasos_borrar    on public.pasos;

create policy pasos_ver on public.pasos
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.es_auxiliar_de(id));

create policy pasos_crear on public.pasos
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy pasos_modificar on public.pasos
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.es_auxiliar_de(id))
  with check (owner_id = (select auth.uid()) or public.es_auxiliar_de(id));

create policy pasos_borrar on public.pasos
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Un auxiliar solo puede cambiar el nº de trabajaderas y su capacidad; el resto es del dueño.
create or replace function public.pasos_limitar_auxiliar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Sin sesión de usuario (por ejemplo, el SQL Editor de Supabase) no se limita nada
  if (select auth.uid()) is not null and old.owner_id is distinct from (select auth.uid()) then
    if (new.owner_id, new.nombre, new.descripcion, new.color, new.fecha_procesion, new.historico_manual, new.fecha_historico)
       is distinct from
       (old.owner_id, old.nombre, old.descripcion, old.color, old.fecha_procesion, old.historico_manual, old.fecha_historico)
    then
      raise exception 'Solo el capataz dueño del paso puede cambiar sus datos' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists pasos_limitar_auxiliar on public.pasos;
create trigger pasos_limitar_auxiliar before update on public.pasos
  for each row execute function public.pasos_limitar_auxiliar();

-- PERSONAS: las veo si son de mi catálogo o costaleros de un paso al que tengo acceso; las creo solo en mi catálogo
-- (los costaleros que añade un auxiliar pasan por anadir_costalero, que los guarda en el catálogo del dueño);
-- las modifico si las veo; las borro solo si son mías.
drop policy if exists personas_propias    on public.personas;
drop policy if exists personas_ver        on public.personas;
drop policy if exists personas_crear      on public.personas;
drop policy if exists personas_modificar  on public.personas;
drop policy if exists personas_borrar     on public.personas;

create policy personas_ver on public.personas
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.puedo_ver_persona(id));

create policy personas_crear on public.personas
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy personas_modificar on public.personas
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.puedo_ver_persona(id))
  with check (owner_id = (select auth.uid()) or public.puedo_ver_persona(id));

create policy personas_borrar on public.personas
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Nadie puede cambiar de dueño a una persona
create or replace function public.personas_no_cambiar_dueno()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'No se puede cambiar el dueño de una persona' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists personas_no_cambiar_dueno on public.personas;
create trigger personas_no_cambiar_dueno before update on public.personas
  for each row execute function public.personas_no_cambiar_dueno();

-- COSTALEROS: acceso al paso, trabajadera del mismo paso y persona del catálogo del DUEÑO del paso
drop policy if exists costaleros_propios on public.costaleros;

create policy costaleros_propios on public.costaleros
  for all to authenticated
  using (public.es_mi_paso(paso_id))
  with check (
    public.es_mi_paso(paso_id)
    and public.persona_del_dueno_del_paso(persona_id, paso_id)
    and exists (select 1 from public.trabajaderas t where t.id = costaleros.trabajadera_id and t.paso_id = costaleros.paso_id)
  );

-- PASO_MIEMBROS: cada auxiliar ve su propia fila y el dueño ve las de su paso. Quitarlos: el dueño los quita
-- y cada auxiliar puede salirse. Nadie inserta ni modifica directamente: se entra con aceptar_invitacion().
drop policy if exists miembros_ver   on public.paso_miembros;
drop policy if exists miembros_quitar on public.paso_miembros;

create policy miembros_ver on public.paso_miembros
  for select to authenticated
  using (user_id = (select auth.uid()) or public.es_dueno_paso(paso_id));

create policy miembros_quitar on public.paso_miembros
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.es_dueno_paso(paso_id));

-- INVITACIONES: solo el dueño ve las de su paso. Se crean y se anulan con funciones.
drop policy if exists invitaciones_ver on public.invitaciones;

create policy invitaciones_ver on public.invitaciones
  for select to authenticated
  using (public.es_dueno_paso(paso_id));

-- Permisos de las tablas nuevas: nada para anónimos
revoke all on public.paso_miembros, public.invitaciones from anon, authenticated;
grant select, delete on public.paso_miembros to authenticated;
grant select on public.invitaciones to authenticated;


-- ------------------------------------------------------------
-- D. Funciones para la app
-- ------------------------------------------------------------

-- Crea el enlace de invitación de un paso (solo el dueño). Si ya hay uno activo, avisa: hay que anularlo antes.
-- Devuelve la clave (token) para montar el enlace.
create or replace function public.crear_invitacion(p_paso uuid)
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

  insert into public.invitaciones (paso_id) values (p_paso) returning token into v_token;
  return v_token;
end;
$$;
revoke all on function public.crear_invitacion(uuid) from public, anon;
grant execute on function public.crear_invitacion(uuid) to authenticated;

-- Anula el enlace activo de un paso (solo el dueño). Quien ya había aceptado sigue dentro.
create or replace function public.anular_invitacion(p_paso uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_dueno_paso(p_paso) then
    raise exception 'Solo el capataz dueño del paso puede anular el enlace' using errcode = '42501';
  end if;
  update public.invitaciones set revocada = true where paso_id = p_paso and not revocada;
end;
$$;
revoke all on function public.anular_invitacion(uuid) from public, anon;
grant execute on function public.anular_invitacion(uuid) to authenticated;

-- Qué paso es, para mostrar «¿Vas a acceder al paso X?». Solo devuelve algo si el enlace es válido.
-- No da acceso a nada: para entrar hay que aceptar.
create or replace function public.ver_invitacion(p_token text)
returns table (paso_id uuid, paso_nombre text, hermandad text, capataz text, ya_tiene_acceso boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.nombre, p.descripcion, c.nombre,
         public.es_mi_paso(p.id)
  from public.invitaciones i
  join public.pasos p on p.id = i.paso_id
  left join public.capataces c on c.id = p.owner_id
  where i.token = p_token and not i.revocada and i.expira_en > now()
    and (select auth.uid()) is not null;
$$;
revoke all on function public.ver_invitacion(text) from public, anon;
grant execute on function public.ver_invitacion(text) to authenticated;

-- Acepta una invitación: añade al usuario como auxiliar del paso. Devuelve el id del paso.
create or replace function public.aceptar_invitacion(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_paso uuid;
begin
  if v_uid is null then
    raise exception 'Hay que iniciar sesión' using errcode = '42501';
  end if;

  select i.paso_id into v_paso
  from public.invitaciones i
  where i.token = p_token and not i.revocada and i.expira_en > now();

  if v_paso is null then
    raise exception 'enlace_no_valido' using errcode = 'P0001';
  end if;

  -- El dueño no se añade como auxiliar de su propio paso
  if public.es_dueno_paso(v_paso) then
    return v_paso;
  end if;

  insert into public.paso_miembros (paso_id, user_id)
  values (v_paso, v_uid)
  on conflict (paso_id, user_id) do nothing;

  return v_paso;
end;
$$;
revoke all on function public.aceptar_invitacion(text) from public, anon;
grant execute on function public.aceptar_invitacion(text) to authenticated;

-- Auxiliares de un paso, con su nombre y correo (solo el dueño). Es la única forma de ver datos de «capataces».
create or replace function public.miembros_del_paso(p_paso uuid)
returns table (user_id uuid, nombre text, email text, desde timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, c.nombre, c.email, m.idate
  from public.paso_miembros m
  join public.capataces c on c.id = m.user_id
  where m.paso_id = p_paso and public.es_dueno_paso(p_paso)
  order by m.idate;
$$;
revoke all on function public.miembros_del_paso(uuid) from public, anon;
grant execute on function public.miembros_del_paso(uuid) to authenticated;

-- Busca personas para añadir como costalero a un paso: las de mi catálogo y las del catálogo del dueño del paso.
-- Si una persona está en los dos, sale solo la del dueño. De las personas del dueño que no están en este paso
-- solo se muestran nombre, apellidos y apodo (el teléfono, solo si ya están en el paso o son mías).
create or replace function public.buscar_personas(p_paso uuid, p_texto text)
returns table (persona_id uuid, nombre text, apellidos text, alias text, telefono text, del_dueno boolean, en_el_paso boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with ctx as (
    select pa.owner_id as dueno, (select auth.uid()) as yo
    from public.pasos pa
    where pa.id = p_paso and public.es_mi_paso(p_paso)
  ),
  q as (
    select lower(btrim(coalesce(p_texto, ''))) as t
  ),
  candidatas as (
    select pe.id, pe.nombre, pe.apellidos, pe.alias, pe.telefono, pe.owner_id,
           (pe.owner_id = ctx.dueno) as del_dueno,
           exists (select 1 from public.costaleros c where c.persona_id = pe.id and c.paso_id = p_paso) as en_el_paso,
           ctx.yo
    from public.personas pe, ctx, q
    where length(q.t) >= 2
      and (pe.owner_id = ctx.dueno or pe.owner_id = ctx.yo)
      and (
        position(q.t in lower(pe.nombre || ' ' || pe.apellidos)) > 0
        or position(q.t in lower(pe.apellidos)) > 0
        or position(q.t in lower(coalesce(pe.alias, ''))) > 0
      )
  )
  select c.id, c.nombre, c.apellidos, c.alias,
         case when c.en_el_paso or c.owner_id = c.yo then c.telefono else null end,
         c.del_dueno, c.en_el_paso
  from candidatas c
  where c.del_dueno
     or not exists (
       select 1 from candidatas d
       where d.del_dueno
         and (
           lower(btrim(d.nombre || ' ' || d.apellidos)) = lower(btrim(c.nombre || ' ' || c.apellidos))
           or (regexp_replace(d.telefono, '\s', '', 'g') <> ''
               and regexp_replace(d.telefono, '\s', '', 'g') = regexp_replace(c.telefono, '\s', '', 'g'))
         )
     )
  order by c.del_dueno desc, c.apellidos, c.nombre
  limit 8;
$$;
revoke all on function public.buscar_personas(uuid, text) from public, anon;
grant execute on function public.buscar_personas(uuid, text) to authenticated;

-- Añade un costalero a un paso. Sirve para el dueño y para los auxiliares, y garantiza que la persona queda
-- siempre en el catálogo del DUEÑO del paso:
--  * p_persona de ese catálogo → se usa tal cual.
--  * p_persona del catálogo del propio auxiliar → se reutiliza la ficha del dueño si ya existe una igual
--    (mismo nombre y apellidos, y mismo teléfono o alguno vacío) y, si no, se copia al catálogo del dueño.
--  * sin p_persona → ficha nueva en el catálogo del dueño (se reutiliza si ya existe la misma: mismo nombre,
--    apellidos y teléfono).
-- Devuelve el id del costalero y el de su persona.
create or replace function public.anadir_costalero(
  p_paso        uuid,
  p_persona     uuid,
  p_nombre      text,
  p_apellidos   text,
  p_telefono    text,
  p_alias       text,
  p_trabajadera uuid,
  p_calzo       numeric,
  p_aspirante   boolean
)
returns table (o_costalero uuid, o_persona uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := (select auth.uid());
  v_dueno     uuid;
  v_origen    public.personas;
  v_nombre    text := btrim(coalesce(p_nombre, ''));
  v_apellidos text := btrim(coalesce(p_apellidos, ''));
  v_tel       text := btrim(coalesce(p_telefono, ''));
  v_alias     text := nullif(btrim(coalesce(p_alias, '')), '');
  v_persona   uuid;
  v_costalero uuid;
begin
  if not public.es_mi_paso(p_paso) then
    raise exception 'No tienes acceso a este paso' using errcode = '42501';
  end if;
  select owner_id into v_dueno from public.pasos where id = p_paso;

  if not exists (select 1 from public.trabajaderas t where t.id = p_trabajadera and t.paso_id = p_paso) then
    raise exception 'La trabajadera no es de este paso' using errcode = '23503';
  end if;

  if p_persona is not null then
    select * into v_origen from public.personas where id = p_persona;
    if not found or v_origen.owner_id not in (v_dueno, v_uid) then
      raise exception 'Persona no disponible' using errcode = '42501';
    end if;
    if v_origen.owner_id = v_dueno then
      v_persona := v_origen.id;
    else
      -- Persona del catálogo del auxiliar: se pasa al del dueño
      v_nombre    := v_origen.nombre;
      v_apellidos := v_origen.apellidos;
      v_tel       := v_origen.telefono;
      v_alias     := v_origen.alias;
      select id into v_persona
      from public.personas
      where owner_id = v_dueno
        and lower(btrim(nombre)) = lower(v_nombre)
        and lower(btrim(apellidos)) = lower(v_apellidos)
        and (regexp_replace(telefono, '\s', '', 'g') = regexp_replace(v_tel, '\s', '', 'g')
             or btrim(telefono) = '' or v_tel = '')
      limit 1;
    end if;
  else
    if v_nombre = '' or v_apellidos = '' then
      raise exception 'Nombre y apellidos son obligatorios' using errcode = '23514';
    end if;
    select id into v_persona
    from public.personas
    where owner_id = v_dueno
      and lower(btrim(nombre)) = lower(v_nombre)
      and lower(btrim(apellidos)) = lower(v_apellidos)
      and v_tel <> ''
      and regexp_replace(telefono, '\s', '', 'g') = regexp_replace(v_tel, '\s', '', 'g')
    limit 1;
  end if;

  if v_persona is null then
    insert into public.personas (owner_id, nombre, apellidos, telefono, alias)
    values (v_dueno, v_nombre, v_apellidos, v_tel, v_alias)
    returning id into v_persona;
  end if;

  insert into public.costaleros (persona_id, paso_id, trabajadera_id, calzo_cm, es_aspirante)
  values (v_persona, p_paso, p_trabajadera, coalesce(p_calzo, 0), coalesce(p_aspirante, false))
  returning id into v_costalero;

  return query select v_costalero, v_persona;
end;
$$;
revoke all on function public.anadir_costalero(uuid, uuid, text, text, text, text, uuid, numeric, boolean) from public, anon;
grant execute on function public.anadir_costalero(uuid, uuid, text, text, text, text, uuid, numeric, boolean) to authenticated;


-- ------------------------------------------------------------
-- Comprobación (opcional): deben salir las dos tablas nuevas con «true» en rowsecurity
-- ------------------------------------------------------------
-- select tablename, rowsecurity from pg_tables
--  where schemaname = 'public' and tablename in ('paso_miembros', 'invitaciones');
