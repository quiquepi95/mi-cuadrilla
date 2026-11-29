# Supabase: guía de puesta en marcha

Estado (sesión 12): **proyecto creado y en marcha** (`acuxcxgxbficqcbjgwyw`), URL y clave publishable ya en `src/environments/`. **Fase 1 escrita** en `supabase/schema.sql`: falta ejecutarla en el SQL Editor. Después, crear los secrets del ping en GitHub (ver abajo).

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
