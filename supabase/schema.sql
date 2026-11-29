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
--  * Nada de acceso anónimo: todo exige haber iniciado sesión (rol authenticated).
--  * Auxiliares (paso_miembros) quedan para más adelante: de momento solo el capataz propietario accede.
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


-- ------------------------------------------------------------
-- 2. Tablas
-- ------------------------------------------------------------

-- Persona: identidad real de un costalero, dentro del catálogo de UN capataz
create table public.personas (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid(),
  nombre          text not null,
  apellidos       text not null default '',
  telefono        text not null default '',
  alias           text,
  pasos_externos  integer not null default 0 check (pasos_externos >= 0),
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid
);

-- Paso
create table public.pasos (
  id                     uuid primary key default gen_random_uuid(),
  owner_id               uuid not null default auth.uid(),
  nombre                 text not null,
  descripcion            text,                       -- hermandad
  imagen_url             text,
  num_trabajaderas       integer not null default 0 check (num_trabajaderas >= 0),
  capacidad_trabajadera  integer not null default 0 check (capacidad_trabajadera >= 0),
  color                  text,                       -- hex, p. ej. #c9a84c
  fecha_procesion        date,
  historico_manual       boolean not null default false,  -- el capataz lo pasó a histórico a mano
  fecha_historico        date,                            -- día en que lo hizo
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid
);

-- Trabajadera
create table public.trabajaderas (
  id                    uuid primary key default gen_random_uuid(),
  paso_id               uuid not null references public.pasos(id) on delete cascade,
  numero                integer not null check (numero >= 1),
  diferencia_altura_cm  numeric(5,1) not null default 0,
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid,
  -- diferida: permite intercambiar números al reordenar sin chocar a mitad de la operación
  constraint trabajaderas_paso_numero_uq unique (paso_id, numero) deferrable initially deferred
);

-- Costalero: registro de una persona en un paso
create table public.costaleros (
  id              uuid primary key default gen_random_uuid(),
  persona_id      uuid not null references public.personas(id),
  paso_id         uuid not null references public.pasos(id) on delete cascade,
  trabajadera_id  uuid not null references public.trabajaderas(id),
  calzo_cm        numeric(4,1) not null default 0 check (calzo_cm >= 0),
  es_aspirante    boolean not null default false,
  activo          boolean not null default true,     -- false = baja o aspirante descartado
  posicion        integer,
  notas           text,                              -- también se usa como motivo de la baja
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid
);

-- Ensayo (la fecha puede quedar vacía: los ensayos copiados de otro paso no la traen)
create table public.ensayos (
  id                  uuid primary key default gen_random_uuid(),
  paso_id             uuid not null references public.pasos(id) on delete cascade,
  fecha               date,
  descripcion         text,
  lugar               text,
  cancelado           boolean not null default false,
  motivo_cancelacion  text,
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid
);

-- Asistencia: si no hay fila, el costalero está «sin marcar»
create table public.asistencias (
  id            uuid primary key default gen_random_uuid(),
  ensayo_id     uuid not null references public.ensayos(id) on delete cascade,
  costalero_id  uuid not null references public.costaleros(id) on delete cascade,
  estado        text not null check (estado in ('presente', 'ausente', 'justificada')),
  notas         text,
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid,
  constraint asistencias_ensayo_costalero_uq unique (ensayo_id, costalero_id)
);

-- Relevo: 1 = Salida ... N = Entrada (el nombre se deduce del orden)
create table public.relevos (
  id            uuid primary key default gen_random_uuid(),
  paso_id       uuid not null references public.pasos(id) on delete cascade,
  orden         integer not null check (orden >= 1),
  calle_inicio  text,
  calle_fin     text,
  marchas       text[] not null default '{}',        -- en orden
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid,
  constraint relevos_paso_orden_uq unique (paso_id, orden) deferrable initially deferred
);

-- Puesto ocupado en un relevo: si no hay fila, el puesto está vacío
create table public.asignaciones_relevo (
  id              uuid primary key default gen_random_uuid(),
  relevo_id       uuid not null references public.relevos(id) on delete cascade,
  trabajadera_id  uuid not null references public.trabajaderas(id),
  columna         integer not null check (columna >= 0),
  costalero_id    uuid not null references public.costaleros(id) on delete cascade,
  nota            text,
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid,
  constraint asignaciones_puesto_uq    unique (relevo_id, trabajadera_id, columna),
  constraint asignaciones_costalero_uq unique (relevo_id, costalero_id)   -- nunca dos veces en el mismo relevo
);

-- Parejas de personas que el capataz ha revisado y NO son duplicados (se guarda con persona_a < persona_b)
create table public.duplicados_descartados (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid(),
  persona_a   uuid not null references public.personas(id) on delete cascade,
  persona_b   uuid not null references public.personas(id) on delete cascade,
  idate timestamptz not null default now(), iuser uuid,
  udate timestamptz not null default now(), uuser uuid,
  constraint duplicados_orden_ck check (persona_a < persona_b),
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
-- 6. Permisos: solo usuarios con sesión, nada para anónimos
-- ------------------------------------------------------------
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
-- 8. Comprobación (opcional): debe salir «true» en las 9 tablas
-- ------------------------------------------------------------
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;