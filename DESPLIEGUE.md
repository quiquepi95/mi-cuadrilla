# Subir la aplicación a internet (gratis)

Guía para publicar la versión web de Mi Cuadrilla y tener una dirección (URL) pública. Preparada en la sesión 13 para retomarla más adelante. **Todavía no está hecho**: cuando se haga, marcarlo en `CONTEXT.md` y `CHANGELOG.md`.

## Para qué hace falta

- Los **enlaces de invitación** de los auxiliares (`/invitacion/<clave>`) necesitan una dirección pública. Hoy se montan con la dirección de la ventana (`http://localhost:8100`), que solo vale en tu ordenador.
- Es el requisito para **verificar la marca en Google** (dominio propio, página de inicio y política de privacidad): ver `GOOGLE-LOGIN-MARCA.md`.
- Es la forma de usar la app desde el móvil sin instalar el APK (es una PWA).

## Recomendación: Cloudflare Pages

Es una web estática (Angular compilado a HTML, JS y CSS en la carpeta `www`), así que vale cualquier alojamiento de archivos estáticos. Cloudflare Pages es el que mejor encaja:

- **Gratis y sin límite de tráfico** para archivos estáticos. El plan gratuito permite 500 compilaciones al mes y hasta 20.000 archivos por publicación (la app tiene unos cientos).
- **Permite uso comercial** en el plan gratuito. Importa porque el modelo de negocio incluye anuncios (AdMob).
- Da una dirección `https://<proyecto>.pages.dev` y HTTPS automático. Más adelante se puede añadir un dominio propio.
- Publica solo cada vez que se sube código a GitHub (el repositorio ya está en `github.com/quiquepi95/mi-cuadrilla`).
- Para una app de una sola página sirve `index.html` en las rutas que no existen (como `/invitacion/…`), siempre que no haya un archivo `404.html`. Aquí no lo hay.

### Alternativas (y por qué no)

| Opción | Gratis | Por qué no la primera |
|---|---|---|
| **Netlify** | Sí, y permite uso comercial | El plan gratuito tiene 300 créditos al mes y **pausa los sitios** cuando se acaban. Es la segunda opción. |
| **Vercel (Hobby)** | Sí | Solo para uso **no comercial**. Los anuncios cuentan como comercial. |
| **GitHub Pages** | Sí | No está permitido para negocios en línea. Además, las rutas internas necesitan un truco con `404.html`. |
| **Firebase Hosting** | Sí (plan Spark) | Buena opción, sobre todo si se usa Firebase Analytics. No lo he comprobado en esta sesión. |

(Condiciones de los planes gratuitos consultadas en diciembre de 2026; conviene releerlas antes de decidir porque cambian.)

## Pasos con Cloudflare Pages

1. **Subir el código a GitHub.** Hay muchos cambios sin confirmar (`git status`): hay que hacer commit y `git push` para que Cloudflare los vea.
2. **Cuenta gratuita** en https://dash.cloudflare.com.
3. **Workers y Pages → Crear → Pages → Conectar con Git** y elegir el repositorio `mi-cuadrilla`.
4. **Configuración de la compilación:**
   - Comando: `npm run build -- --configuration production`
   - Directorio de salida: `www`
   - Variable de entorno `NODE_VERSION` con la versión de Node que usas (ahora, la 24; si da error, probar la 22).
5. **Guardar y desplegar.** Al terminar da una dirección `https://<proyecto>.pages.dev`.
6. **Dar de alta la dirección en los sitios donde se inicia sesión** (si no, el login con Google falla en la web publicada):
   - **Supabase** → Authentication → URL Configuration: **Site URL** con la nueva dirección y, en **Redirect URLs**, `https://<proyecto>.pages.dev/**`. Se dejan también las de `localhost`.
   - **Google Cloud** → Google Auth Platform → Clientes → el cliente web → **Orígenes de JavaScript autorizados**: añadir `https://<proyecto>.pages.dev`. La URI de redirección sigue siendo la de Supabase (`…supabase.co/auth/v1/callback`) y no cambia.
7. **`urlPublica`:** poner la dirección en `src/environments/environment.prod.ts` (`urlPublica: 'https://<proyecto>.pages.dev'`), subirlo a GitHub y esperar a que se vuelva a publicar. Con eso, los enlaces de invitación que se creen desde cualquier sitio (también desde el APK de Android) llevan la dirección pública.
8. **Probar:** abrir la dirección, iniciar sesión con Google, crear un paso y abrir un enlace de invitación con otra cuenta.

## Después

- **Dominio propio** (por ejemplo `micuadrilla.app`): en Cloudflare Pages → Dominios personalizados. Hace falta para la verificación de marca de Google. Hay que repetir el paso 6 con el dominio nuevo.
- **Política de privacidad** y página de inicio: crearlas en la propia app o en una página aparte del mismo dominio (requisito de `GOOGLE-LOGIN-MARCA.md`).
- **Android:** los enlaces de invitación se abren en el navegador. Para que los abra la app instalada hay que configurar «enlaces de la aplicación» (deep links) en Capacitor, junto con el login con Google en el APK (pendiente).
- **Avisos del build de producción:** compila bien, con dos avisos de tamaño de estilos (`detalle-paso.page.scss` y `tablero-relevos.component.scss` pasan de los 9 kB de presupuesto). No impiden publicar; limpiar el código repetido de estilos o subir el límite en `angular.json`.
- **Analítica:** si se elige Cloudflare Web Analytics, se activa desde el panel de Cloudflare (Analytics y registros → Web Analytics) para el proyecto, y añade un solo script. No usa cookies. Decisión y alternativas en CONTEXT.md (tabla de stack y «Pendiente / Futuro»).
- **Instalar en el móvil:** pendiente escribir las instrucciones de «Añadir a pantalla de inicio» para los usuarios (ver CONTEXT.md). Se puede comprobar ya src/manifest.webmanifest y los iconos.
