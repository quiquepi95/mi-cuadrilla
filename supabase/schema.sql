-- ============================================================
-- Mi Cuadrilla · Esquema de la base de datos (Supabase / Postgres)
-- ============================================================
-- Cómo ejecutarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Es para un proyecto vacío: se ejecuta UNA sola vez. Si da error a medias,
-- avisa antes de volver a ejecutarlo (algunas tablas ya estarán creadas).
--
-- Reglas del diseño
--  * Cada capataz solo ve y toca lo suyo (RLS por owner_id). Un capataz nunca ve las personas de otro.
--  * Auditoría en TODAS las tablas: idate (fecha de inserción), iuser (quién inserta),
--    udate (fecha de modificación), uuser (quién modifica). Las rellena un trigger con auth.uid(),
--    así nadie puede falsearlas desde la API.
--  * Los textos tienen límite de longitud (check char_length): nombres 100, nombre del paso 150, hermandad 250,
--    lugares/calles/descripción de ensayo 150, marchas 150 cada una, motivo de cancelación 100, notas 2000 (las notas de un evento, 10000). Si se cambia uno,
--    cambiar también el maxlength de los formularios de la app.
--  * Nada de acceso anónimo: todo exige haber iniciado sesión (rol authenticated).
--  * capataces: lista interna (nadie la ve desde la app) con correo y último acceso; owner_id apunta a ella.
--  * Auxiliares (paso_miembros) e invitaciones por enlace: sección 9 (igual que supabase/migracion-06-equipo-auxiliares.sql).
-- ============================================================


-- ------------------------------------------------------------
-- 1. Auditoría: función y trigger común
-- ------------------------------------------------------------
create or replace function public.auditoria()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.idate := now();
    new.iuser := auth.uid();
    new.udate := now();
    new.uuser := auth.uid();
  else
    -- en una modificación, lo de inserción no se puede cambiar
    new.idate := old.idate;
    new.iuser := old.iuser;
    new.udate := now();
    new.uuser := auth.uid();
  end if;
  return new;
end;
$$;


-- Comprueba que ninguna marcha de la lista pase de `limite` caracteres (un check no admite subconsultas, por eso es una función)
create or replace function public.marchas_cortas(marchas text[], limite integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(char_length(m) <= limite), true) from unnest(marchas) as m;
$$;

-- ------------------------------------------------------------
-- 2. Tablas
--    Todas llevan al final los 4 campos de auditoría (idate, iuser, udate, uuser).
--    No hace falta rellenarlos: los pone el trigger de la sección 4.
-- ------------------------------------------------------------

-- CAPATACES: lista interna de quienes han entrado en la app (para nosotros, no para los usuarios).
-- Su id es el mismo que el de Supabase Auth (auth.users). Los pasos y las personas cuelgan de aquí (owner_id).
-- Nadie la lee ni la escribe desde la app: tiene RLS sin políticas y sin permisos para anon/authenticated.
-- Se rellena sola: un trigger la crea al registrarse alguien (sección 5b) y la función registrar_acceso()
-- actualiza ultimo_acceso cada vez que se abre la app.
create table public.capataces (
  id             uuid primary key references auth.users(id) on delete cascade,  -- mismo id que el usuario de Supabase Auth
  email          text,                                                          -- correo de la cuenta de Google
  nombre         text,                                                          -- nombre que da Google
  avatar_url     text,                                                          -- foto de la cuenta de Google
  ultimo_acceso  timestamptz not null default now(),                            -- última vez que abrió la app
  idate          timestamptz not null default now(),                            -- primera vez que entró
  udate          timestamptz not null default now()                             -- última modificación de la fila
);
create unique index capataces_email_uq on public.capataces (lower(email));
-- PERSONAS: identidad real de un costalero, dentro del catálogo de UN capataz.
-- Una misma persona puede estar en varios pasos (eso se guarda en «costaleros»).
create table public.personas (
  id              uuid primary key default gen_random_uuid(),   -- identificador único e inmutable de la persona
  owner_id        uuid not null default auth.uid() references public.capataces(id) on delete cascade,             -- capataz dueño del catálogo (se rellena solo con el usuario de la sesión)
  nombre          text not null check (char_length(nombre) <= 100),                                -- nombre de pila (obligatorio)
  apellidos       text not null default '' check (char_length(apellidos) <= 100),                     -- apellidos
  telefono        text not null default '' check (char_length(telefono) <= 30),                     -- teléfono: identificador humano principal; sirve para detectar duplicados
  alias           text check (char_length(alias) <= 100),                                         -- apodo, solo informativo
  pasos_externos  integer not null default 0 check (pasos_externos >= 0),  -- otros pasos que saca fuera de tu cuadrilla; cuenta como carga al repartir relevos
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
);

-- PASOS: el proyecto principal. Un capataz puede tener varios.
create table public.pasos (
  id                     uuid primary key default gen_random_uuid(),   -- identificador único del paso
  owner_id               uuid not null default auth.uid() references public.capataces(id) on delete cascade,             -- capataz propietario (se rellena solo)
  nombre                 text not null check (char_length(nombre) <= 150),                                -- nombre del paso (único dato obligatorio al crearlo)
  descripcion            text check (char_length(descripcion) <= 250),                                         -- hermandad (ej.: «Hermandad de los Estudiantes»)
  num_trabajaderas       integer not null default 0 check (num_trabajaderas >= 0),         -- cuántas trabajaderas tiene
  capacidad_trabajadera  integer not null default 0 check (capacidad_trabajadera >= 0),    -- costaleros que caben en cada trabajadera (igual en todas)
  color                  text check (char_length(color) <= 7),                                         -- color elegido por el capataz, en hexadecimal (ej.: #c9a84c)
  fecha_procesion        date,                                         -- día de la procesión; al pasar, el paso se considera histórico
  historico_manual       boolean not null default false,               -- true = el capataz lo pasó a histórico a mano antes de la fecha
  fecha_historico        date,                                         -- día en que lo pasó a histórico a mano
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
);

-- TRABAJADERAS: cada fila (o «trabajadera») del paso.
create table public.trabajaderas (
  id                    uuid primary key default gen_random_uuid(),                       -- identificador único; los costaleros y medidas van ligados a él
  paso_id               uuid not null references public.pasos(id) on delete cascade,      -- paso al que pertenece (si se borra el paso, se borran sus trabajaderas)
  numero                integer not null check (numero >= 1),                             -- posición en el paso (1, 2, 3...); cambia al reordenar
  diferencia_altura_cm  numeric(5,1) not null default 0,                                  -- diferencia de altura con la trabajadera de referencia (0 = la más alta); se mide en la igualá y se escribe a mano
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid,                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
  -- diferida: permite intercambiar números al reordenar sin chocar a mitad de la operación
  constraint trabajaderas_paso_numero_uq unique (paso_id, numero) deferrable initially deferred
);

-- COSTALEROS: registro de una persona en un paso (puede estar en varios, con trabajadera y calzo distintos).
-- Nombre, apellidos y teléfono se leen de «personas», no de aquí.
create table public.costaleros (
  id              uuid primary key default gen_random_uuid(),                  -- identificador único de este registro (persona + paso)
  persona_id      uuid not null references public.personas(id),                -- persona real
  paso_id         uuid not null references public.pasos(id) on delete cascade, -- paso en el que está (si se borra el paso, se borran sus registros)
  trabajadera_id  uuid not null references public.trabajaderas(id),            -- trabajadera que tiene asignada en este paso
  calzo_cm        numeric(4,1) not null default 0 check (calzo_cm >= 0),       -- suplemento en cm respecto al más alto de su trabajadera (admite 0.5, 1.5...); 0 = el más alto
  es_aspirante    boolean not null default false,                              -- etiqueta «Aspirante» (cuenta igual que un costalero normal)
  activo          boolean not null default true,                               -- false = dado de baja o aspirante descartado en este paso (no cuenta en listados)
  posicion        integer,                                                     -- posición dentro de la trabajadera (para un mapa visual futuro)
  notas           text check (char_length(notas) <= 2000),                                                        -- texto libre; también guarda el motivo de la baja
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid,                                -- AUDITORÍA: quién la modificó por última vez (trigger)
  constraint costaleros_persona_paso_uq unique (persona_id, paso_id)    -- una persona solo puede estar una vez en cada paso (si se da de baja, se reactiva el mismo registro)
);

-- ENSAYOS (en la app se llaman «eventos»): la fecha puede quedar vacía (los eventos copiados de otro paso no la traen).
create table public.ensayos (
  id                  uuid primary key default gen_random_uuid(),                  -- identificador único del ensayo
  paso_id             uuid not null references public.pasos(id) on delete cascade, -- paso al que pertenece
  fecha               date,                                                        -- día del ensayo (vacío = pendiente de poner)
  tipo                text not null default 'ensayo' check (tipo in ('ensayo', 'otros')),   -- 'ensayo' = se pasa lista y cuenta; 'otros' = igualá, convivencia, retranqueo...: solo marca la fecha, sin lista ni estadísticas
  descripcion         text check (char_length(descripcion) <= 150),                                                        -- nombre libre: «Ensayo 1», «Mudá», «Retranqueo»...
  lugar               text check (char_length(lugar) <= 150),                                                        -- dónde es (puede cambiar de un ensayo a otro)
  notas               text check (char_length(notas) <= 10000),                    -- notas libres del evento (por ejemplo, el texto de una charla en la igualá)
  cancelado           boolean not null default false,                              -- true = cancelado (lluvia, etc.): no cuenta como próximo ni se pasa lista
  motivo_cancelacion  text check (char_length(motivo_cancelacion) <= 100),                                                        -- por qué se canceló (se borra al quitar la cancelación)
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
);

-- ASISTENCIAS: si no hay fila para un costalero en un ensayo, está «sin marcar».
create table public.asistencias (
  id            uuid primary key default gen_random_uuid(),                          -- identificador único
  ensayo_id     uuid not null references public.ensayos(id) on delete cascade,       -- ensayo al que se refiere
  costalero_id  uuid not null references public.costaleros(id) on delete cascade,    -- costalero (registro en el paso)
  estado        text not null check (estado in ('presente', 'ausente', 'justificada')), -- presente / ausente / ausencia justificada
  notas         text check (char_length(notas) <= 2000),                                                                -- motivo de la ausencia o justificación (solo para ausente y justificada)
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid,                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
  constraint asistencias_ensayo_costalero_uq unique (ensayo_id, costalero_id)        -- un solo estado por costalero y ensayo
);

-- RELEVOS: un tramo de la procesión. 1 = Salida ... N = Entrada (el nombre se deduce del orden, no se guarda).
create table public.relevos (
  id            uuid primary key default gen_random_uuid(),                          -- identificador único del relevo
  paso_id       uuid not null references public.pasos(id) on delete cascade,         -- paso al que pertenece
  orden         integer not null check (orden >= 1),                                 -- posición: 1 = Salida, el último = Entrada, los de en medio = Relevo 1, 2...
  calle_inicio  text check (char_length(calle_inicio) <= 150),                                                                -- calle donde empieza el relevo
  calle_fin     text check (char_length(calle_fin) <= 150),                                                                -- calle donde termina el relevo
  marchas       text[] not null default '{}' check (public.marchas_cortas(marchas, 150)),                                        -- marchas que se tocan en este relevo, en orden
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid,                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
  constraint relevos_paso_orden_uq unique (paso_id, orden) deferrable initially deferred
);

-- ASIGNACIONES_RELEVO: un puesto ocupado dentro de un relevo. Si no hay fila, el puesto está vacío.
create table public.asignaciones_relevo (
  id              uuid primary key default gen_random_uuid(),                        -- identificador único
  relevo_id       uuid not null references public.relevos(id) on delete cascade,     -- relevo en el que va
  trabajadera_id  uuid not null references public.trabajaderas(id),                  -- fila donde va en ESTE relevo (puede no ser la suya)
  columna         integer not null check (columna >= 0),                             -- puesto dentro de la trabajadera (0, 1, 2...)
  costalero_id    uuid not null references public.costaleros(id) on delete cascade,  -- quién ocupa el puesto
  nota            text check (char_length(nota) <= 2000),                                                              -- ej.: «va con calzo de 2 cm» (útil si va en una trabajadera que no es la suya)
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid,                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
  -- diferidas: permiten intercambiar dos costaleros de puesto (o recolocar varios) en una sola operación sin chocar a mitad
  constraint asignaciones_puesto_uq    unique (relevo_id, trabajadera_id, columna) deferrable initially deferred,  -- un puesto solo puede tener una persona
  constraint asignaciones_costalero_uq unique (relevo_id, costalero_id) deferrable initially deferred  -- nunca dos veces el mismo costalero en el mismo relevo
);

-- DUPLICADOS_DESCARTADOS: parejas de personas que el capataz ya revisó y NO son la misma persona.
create table public.duplicados_descartados (
  id          uuid primary key default gen_random_uuid(),                            -- identificador único
  owner_id    uuid not null default auth.uid() references public.capataces(id) on delete cascade,                                      -- capataz que tomó la decisión (se rellena solo)
  persona_a   uuid not null references public.personas(id) on delete cascade,        -- una persona de la pareja (siempre la de id menor)
  persona_b   uuid not null references public.personas(id) on delete cascade,        -- la otra persona (siempre la de id mayor)
  idate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se insertó la fila (lo pone el trigger)
  iuser           uuid,                                -- AUDITORÍA: quién la insertó (auth.uid(), lo pone el trigger)
  udate           timestamptz not null default now(),  -- AUDITORÍA: cuándo se modificó por última vez (trigger)
  uuser           uuid,                                 -- AUDITORÍA: quién la modificó por última vez (trigger)
  constraint duplicados_orden_ck check (persona_a < persona_b),                      -- evita guardar la misma pareja dos veces en distinto orden
  constraint duplicados_pareja_uq unique (owner_id, persona_a, persona_b)
);

-- ------------------------------------------------------------
-- 3. Índices (las claves ajenas no los crean solas)
-- ------------------------------------------------------------
create index on public.personas (owner_id);
create index on public.pasos (owner_id);
create index on public.trabajaderas (paso_id);
create index on public.costaleros (paso_id);
create index on public.costaleros (persona_id);
create index on public.costaleros (trabajadera_id);
create index on public.ensayos (paso_id);
create index on public.asistencias (costalero_id);   -- (ensayo_id, costalero_id) ya tiene su índice único
create index on public.relevos (paso_id);
create index on public.asignaciones_relevo (trabajadera_id);
create index on public.asignaciones_relevo (costalero_id);
create index on public.duplicados_descartados (persona_a);
create index on public.duplicados_descartados (persona_b);


-- ------------------------------------------------------------
-- 4. Triggers de auditoría (uno por tabla)
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'personas', 'pasos', 'trabajaderas', 'costaleros', 'ensayos',
    'asistencias', 'relevos', 'asignaciones_relevo', 'duplicados_descartados'
  ] loop
    execute format(
      'create trigger auditoria before insert or update on public.%I
         for each row execute function public.auditoria()', t);
  end loop;
end $$;


-- ------------------------------------------------------------
-- 5. Seguridad: RLS
-- ------------------------------------------------------------

-- ¿El paso es mío? (security definer para no depender de las políticas de la tabla pasos;
-- solo devuelve un sí/no sobre MI propio usuario)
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
  );
$$;
revoke all on function public.es_mi_paso(uuid) from public, anon;
grant execute on function public.es_mi_paso(uuid) to authenticated;

alter table public.capataces              enable row level security;  -- sin políticas: nadie la toca desde la API
alter table public.personas               enable row level security;
alter table public.pasos                  enable row level security;
alter table public.trabajaderas           enable row level security;
alter table public.costaleros             enable row level security;
alter table public.ensayos                enable row level security;
alter table public.asistencias            enable row level security;
alter table public.relevos                enable row level security;
alter table public.asignaciones_relevo    enable row level security;
alter table public.duplicados_descartados enable row level security;

-- Tablas con owner_id propio
create policy personas_propias on public.personas
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy pasos_propios on public.pasos
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy duplicados_propios on public.duplicados_descartados
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.personas p where p.id = persona_a and p.owner_id = (select auth.uid()))
    and exists (select 1 from public.personas p where p.id = persona_b and p.owner_id = (select auth.uid()))
  );

-- Tablas que cuelgan de un paso
create policy trabajaderas_propias on public.trabajaderas
  for all to authenticated
  using (public.es_mi_paso(paso_id))
  with check (public.es_mi_paso(paso_id));

create policy ensayos_propios on public.ensayos
  for all to authenticated
  using (public.es_mi_paso(paso_id))
  with check (public.es_mi_paso(paso_id));

create policy relevos_propios on public.relevos
  for all to authenticated
  using (public.es_mi_paso(paso_id))
  with check (public.es_mi_paso(paso_id));

-- El costalero debe ser de mi paso, con una trabajadera de ese mismo paso y una persona de mi catálogo
create policy costaleros_propios on public.costaleros
  for all to authenticated
  using (public.es_mi_paso(paso_id))
  with check (
    public.es_mi_paso(paso_id)
    and exists (select 1 from public.personas p where p.id = persona_id and p.owner_id = (select auth.uid()))
    and exists (select 1 from public.trabajaderas t where t.id = costaleros.trabajadera_id and t.paso_id = costaleros.paso_id)
  );

-- Asistencias y puestos: cuelgan de un ensayo o de un relevo, que cuelgan de un paso
create policy asistencias_propias on public.asistencias
  for all to authenticated
  using (exists (select 1 from public.ensayos e where e.id = ensayo_id and public.es_mi_paso(e.paso_id)))
  with check (exists (select 1 from public.ensayos e where e.id = ensayo_id and public.es_mi_paso(e.paso_id)));

create policy asignaciones_propias on public.asignaciones_relevo
  for all to authenticated
  using (exists (select 1 from public.relevos r where r.id = relevo_id and public.es_mi_paso(r.paso_id)))
  with check (
    -- el relevo es de mi paso, y la trabajadera y el costalero son de ese mismo paso
    exists (
      select 1
      from public.relevos r
      join public.trabajaderas t on t.id = asignaciones_relevo.trabajadera_id and t.paso_id = r.paso_id
      join public.costaleros  c on c.id = asignaciones_relevo.costalero_id and c.paso_id = r.paso_id
      where r.id = asignaciones_relevo.relevo_id and public.es_mi_paso(r.paso_id)
    )
  );


-- ------------------------------------------------------------
-- 5b. Alta y último acceso de los capataces
-- ------------------------------------------------------------

-- Al registrarse alguien en Supabase Auth, se crea su fila en «capataces»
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

create trigger capataz_alta after insert on auth.users
  for each row execute function public.alta_capataz();

-- La app la llama cada vez que se abre con una sesión iniciada: crea la fila si faltara y pone ultimo_acceso = ahora.
-- Solo toca la fila del propio usuario (auth.uid()).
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

-- ------------------------------------------------------------
-- 6. Permisos: solo usuarios con sesión, nada para anónimos
-- ------------------------------------------------------------
revoke all on public.capataces from anon, authenticated;  -- solo la tocan los triggers y registrar_acceso()
revoke all on public.personas, public.pasos, public.trabajaderas, public.costaleros, public.ensayos,
              public.asistencias, public.relevos, public.asignaciones_relevo, public.duplicados_descartados
  from anon;

grant select, insert, update, delete on
  public.personas, public.pasos, public.trabajaderas, public.costaleros, public.ensayos,
  public.asistencias, public.relevos, public.asignaciones_relevo, public.duplicados_descartados
  to authenticated;


-- ------------------------------------------------------------
-- 7. Ping para que Supabase no pause el proyecto por inactividad
--    (lo llama la tarea programada de GitHub Actions, ver .github/workflows/supabase-ping.yml)
--    Solo devuelve la hora: no toca datos y es seguro dejarlo abierto.
-- ------------------------------------------------------------
create or replace function public.ping()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now(); $$;
grant execute on function public.ping() to anon, authenticated;

-- ------------------------------------------------------------
-- 8. Comprobación (opcional): debe salir «true» en las 12 tablas
-- ------------------------------------------------------------
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;


-- ============================================================
-- 9. Equipo: auxiliares e invitaciones por enlace
--    (igual que supabase/migracion-06-equipo-auxiliares.sql; ver ahí la explicación completa)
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
