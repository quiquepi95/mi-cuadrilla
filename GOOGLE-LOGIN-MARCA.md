# Mostrar «Mi Cuadrilla» (y no el dominio de Supabase) en la pantalla de permisos de Google

Documento para consultar más adelante (guardado en la sesión 13). **No es urgente:** mientras la app esté en pruebas con pocas personas no hace falta hacer nada.

## El problema

Al pulsar «Entrar con Google», la pantalla de permisos muestra `acuxcxgxbficqcbjgwyw.supabase.co` junto al título. Pasa porque Google redirige a través de la dirección de Supabase (`/auth/v1/callback`) y, mientras la marca de la app no esté verificada, enseña ese dominio. Da poca confianza y hace más fácil el phishing.

## Solución elegida: verificar la marca en Google (gratis)

Según la documentación de Supabase ([Sign in with Google](https://supabase.com/docs/guides/auth/social-login/auth-google)), las secciones **Branding** y **Verification** de Google Auth Platform hacen que la pantalla de permisos muestre el logotipo y el nombre de la app en lugar del ID del proyecto de Supabase. La verificación de marca no es automática y puede tardar **unos días laborables**.

### Qué hay que tener antes

1. **Un dominio propio** (por ejemplo `micuadrilla.app`). Google lo exige para verificar la marca, y también sirve para publicar la web de la app.
2. **Una página de inicio** de la app en ese dominio.
3. **Una página de política de privacidad** en ese mismo dominio. Debe explicar qué datos se guardan (correo y nombre de la cuenta de Google, y los datos de la cuadrilla) y para qué. Los términos de servicio son opcionales.
4. **El dominio verificado en Google Search Console** (https://search.google.com/search-console), con la misma cuenta de Google que usa el proyecto de Google Cloud.
5. Un **logotipo** cuadrado (PNG o JPG, de 120 x 120 px como mínimo y hasta 1 MB). Sirve el icono de la app (`resources/icon-only.svg` exportado a PNG).

### Pasos

1. Entra en https://console.cloud.google.com/auth/branding con el proyecto de Google Cloud que ya creaste.
2. En **Branding** rellena:
   - Nombre de la aplicación: `Mi Cuadrilla`.
   - Correo de asistencia al usuario.
   - Logotipo de la app.
   - Página principal de la aplicación, enlace a la política de privacidad y (opcional) a los términos.
   - **Dominios autorizados:** el dominio propio (por ejemplo `micuadrilla.app`).
   - Correo de contacto del desarrollador.
3. En **Audience** (Público) comprueba que el tipo de usuario es **Externo** y pasa el estado de «Pruebas» a **«En producción»**. En pruebas solo pueden entrar los usuarios de prueba y el permiso caduca a los 7 días.
4. En **Data Access** (Acceso a datos) deja solo los permisos básicos: `openid`, `.../auth/userinfo.email` y `.../auth/userinfo.profile`. Si se añaden más (sobre todo los «sensibles» o «restringidos»), la verificación se alarga mucho.
5. En **Verification** (Verificación) pulsa el botón para **verificar la marca** y espera la respuesta de Google por correo. Si piden algo más, lo indican en ese mismo panel.
6. Cuando esté aprobada, prueba el login desde una ventana de incógnito y comprueba que sale «Mi Cuadrilla» con el logotipo.

### Al publicar la app (no olvidar)

- En Google Cloud, en el cliente OAuth: añadir el dominio de producción a **Orígenes de JavaScript autorizados** y quitar `http://localhost:8100` cuando ya no haga falta.
- En Supabase (Authentication → URL Configuration): cambiar **Site URL** al dominio de producción y añadirlo a **Redirect URLs**.

## Alternativas descartadas por ahora

- **Dominio propio en Supabase** (por ejemplo `auth.micuadrilla.app`): es la recomendación más fuerte de Supabase, pero es un complemento de pago. Se puede combinar más adelante con la verificación de marca.
- **Login con Google Identity Services** y `signInWithIdToken`: gratis y no pasa por la dirección de Supabase, pero hay que cambiar el código y complica el APK de Android.

## Lo que ya está hecho

- Proyecto de Google Cloud con cliente OAuth «Aplicación web» y proveedor Google activado en Supabase (ver CHANGELOG 0.13.0).
