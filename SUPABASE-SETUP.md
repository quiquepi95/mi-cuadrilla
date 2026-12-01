# Supabase: guía de puesta en marcha

Estado (sesión 12): **proyecto creado, esquema (fase 1) ejecutado y ping automático funcionando.** Siguiente: fase 2, login con Google.

## Tanda 1: crear el proyecto (unos 5 minutos)

1. Entrar en https://supabase.com, pulsar **Start your project** e iniciar sesión (GitHub o el correo de `enriqueprogrammer`).
2. Crear una organización si la pide (el nombre da igual; plan **Free**).
3. **New project**:
   - **Name:** `mi-cuadrilla`
   - **Database password:** generarla y guardarla en un gestor de contraseñas. Es la de la base de datos, no se usa en la app.
   - **Region:** una de Europa (Frankfurt `eu-central-1` o Londres). Es lo más cercano y conviene por el RGPD (se guardan nombres y teléfonos).
4. Esperar un par de minutos a que termine de crearse.
5. **Project Settings → API** (o **API Keys**): copiar
   - **Project URL** (`https://xxxx.supabase.co`)
   - la clave pública **anon** o **publishable** (puede ir en la app, la protege RLS).
6. **Nunca** usar la clave `service_role` / `secret` en la app: salta todas las protecciones.

Los dos valores van en `src/environments/environment.ts` (o en variables de entorno; ver `SUPABASE_URL` y `SUPABASE_ANON_KEY` en CONTEXT.md).

## Tanda 2: login con Google (más adelante, fase 2)

1. En https://console.cloud.google.com crear un proyecto y configurar la **pantalla de consentimiento OAuth** (tipo externo).
2. Crear credenciales **OAuth client ID** de tipo *Web application*. URI de redirección autorizada: la que muestra Supabase en **Authentication → Providers → Google** (`https://xxxx.supabase.co/auth/v1/callback`).
3. Pegar *Client ID* y *Client secret* en ese panel de Supabase y activar Google.
4. Para Android hará falta además un cliente OAuth y la huella SHA-1 del APK.

## Fases propuestas

1. **Esquema SQL y RLS:** `supabase/schema.sql` con las tablas (personas, pasos, trabajaderas, costaleros, ensayos, asistencias, relevos, parejas de duplicados descartadas) y sus políticas. Se ejecuta en **SQL Editor**. Solo necesita el proyecto creado.
2. **Login con Google** y guardia de rutas.
3. **Servicios reales:** sustituir `MockDataService` y `PersonasService` por consultas a Supabase, pantalla por pantalla.
4. **Guardar lo que hoy se pierde:** relevos, vista "en fila" y parejas de duplicados descartadas.

Auxiliares e invitaciones quedan para después.

## Decisiones ya tomadas

- Cada capataz ve solo su propio catálogo de costaleros (RLS por `owner_id`). Ver "Roles de usuario" en `CONTEXT.md`.

## Pendiente de decidir

- **Datos de prueba:** ¿script `seed` opcional solo para desarrollo, o quitarlos del todo?
- Crear el proyecto y pasar la URL y la clave pública.

## Ejecutar el esquema y activar el ping (pasos manuales)

1. Supabase → **SQL Editor** → **New query** → pegar todo `supabase/schema.sql` → **Run**. Es para un proyecto vacío: se ejecuta una sola vez.
2. Comprobar: **Table Editor** debe mostrar 9 tablas, todas con RLS activado (candado). O ejecutar la consulta del final del archivo.
3. GitHub → repositorio `mi-cuadrilla` → **Settings → Secrets and variables → Actions → New repository secret**: `SUPABASE_URL` (la URL del proyecto) y `SUPABASE_KEY` (la clave publishable).
4. Pestaña **Actions** → **Supabase ping** → **Run workflow** para probarlo. Debe salir en verde. Después se lanza solo cada 3 días.
5. Si el repositorio es público y no tiene actividad en 60 días, GitHub desactiva las tareas programadas: habría que reactivarla desde Actions.

## Migraciones posteriores (proyecto ya creado)

- **`supabase/migracion-01-capataces.sql`** (sesión 13): crea la tabla interna `capataces` (correo y último acceso, que nadie ve desde la app), el trigger de alta, la función `registrar_acceso()` y las claves foráneas de `owner_id`. Supabase → SQL Editor → New query → pegar todo → Run. Se puede ejecutar más de una vez. Para un proyecto nuevo no hace falta: ya está en `schema.sql`.
- **supabase/migracion-02-tipo-evento.sql** (sesión 13): añade la columna tipo a ensayos ('ensayo' u 'otros'). Las dos migraciones se ejecutan en orden; para un proyecto nuevo no hacen falta (ya están en schema.sql).
- **supabase/migracion-03-notas-evento.sql** (sesión 13): añade la columna notas (hasta 10000 caracteres) a ensayos. Ejecutar las tres migraciones en orden.
- **supabase/migracion-04-costalero-unico-por-paso.sql** (sesión 13): una persona solo puede estar una vez en cada paso (unique persona_id + paso_id en costaleros). Si ya hay repetidas, avisa y no cambia nada.
- **supabase/migracion-05-relevos-restricciones-diferidas.sql** (sesión 13): hace diferidas las restricciones de unicidad de asignaciones_relevo para poder intercambiar costaleros de puesto. Necesaria para los relevos.
- **supabase/migracion-06-equipo-auxiliares.sql** (sesión 13): tablas paso_miembros e invitaciones, es_mi_paso incluye a los auxiliares, reglas nuevas en pasos, personas y costaleros, y las funciones del equipo. Ejecutar tras la 05. No rompe la app actual.
