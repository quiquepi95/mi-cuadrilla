# CHANGELOG — Mi Cuadrilla

Registro de cambios por sesión de trabajo. Cada entrada indica la fecha, lo que se hizo y el estado actual del proyecto.

---

## [0.18.0] — 2026-12-15 · Sesión 18: UX móvil, mejoras de formularios y búsqueda sin tildes

### ✅ Hecho

**Recargar al pulsar el logo**
- El nombre "Mi Cuadrilla" y el icono del sidebar son ahora un botón que llama a `window.location.reload()`. Al pasar el cursor baja la opacidad. Funciona igual en el sidebar colapsado (solo icono)

**Lista de costaleros activos en Editar paso**
- El texto "X costaleros" de cada trabajadera se convierte en botón desplegable/plegable que muestra los costaleros activos (nombre y apellidos, con alias si lo tienen). Los costaleros de baja no aparecen. Ordenados por nombre

**Borrar paso (solo para el dueño)**
- Botón "Borrar paso" en la ficha del paso, junto a "Pasar a histórico". Solo visible para el dueño de un paso no histórico
- Confirmación inline con aviso explícito de que se eliminan costaleros, ensayos, asistencias y relevos, y que no tiene vuelta atrás
- Usa el método `PasosRepository.eliminarPaso()` que ya existía

**Avatar del costalero con el color del paso**
- El círculo con las iniciales en la pestaña Trabajaderas usa el color del paso en vez del dorado fijo

**Calzo y diferencia de altura: decimales con coma**
- Los cuatro inputs numéricos de calzo y diferencia pasan de `type="number"` a `type="text" inputmode="decimal"`
- Aceptan tanto coma como punto al escribir y convierten al número correcto al guardar (`replace(',', '.')`)
- Los placeholders muestran coma (`0,5`, `1,5...`)
- Los valores al abrir el campo ya se muestran con coma si tienen decimales
- Afecta a: ficha del costalero (editar), nuevo costalero, editar paso y diferencia inline en la ficha del paso

**Compactación del detalle del paso en móvil**
- Hero: icono + título + descripción en una sola línea (antes el icono iba apilado encima)
- Botones del hero: texto corto en móvil ("Editar · Historificar · Borrar", "Copiar · Reabrir") con letra y padding reducidos, en una sola línea. En escritorio se mantiene el texto largo
- Stats: grid de 2 columnas compactas en móvil (menos padding, iconos y fuente más pequeños)

**Compactación de Mis Pasos en móvil**
- Stats en grid de 2 columnas compactas, igual que el detalle del paso

**Color del chip de costaleros por trabajadera**
- Antes solo había rojo cuando superaba la capacidad. Ahora tres estados:
  - 🔴 Rojo: menos costaleros que la capacidad (falta gente)
  - 🟡 Dorado: exactamente la capacidad (completo)
  - 🟢 Verde: más costaleros que la capacidad (hay rotación)

**Búsqueda sin tildes ni mayúsculas**
- Nueva función `normalizar()` en `core/utils/texto.ts` (elimina diacríticos con `normalize('NFD')` y pasa a minúsculas)
- Aplicada en `PersonasService.buscar()` (autocompletar al añadir costalero), `gruposMismoNombre()` (detección de duplicados) y el buscador del listado global de costaleros
- Ahora "hector", "Héctor" y "HÉCTOR" encuentran a Héctor

**Eliminar barra de autocompletado del teclado en móvil**
- `autocomplete="new-password"` y después `autocomplete="one-time-code"` añadidos en los 7 formularios y todos sus inputs
- Inputs señuelo ocultos (`username` + `password`) al inicio de cada formulario para que Chrome los "absorba"
- **Resultado:** funciona en Samsung Browser y en el APK (WebView). Chrome en Android lo ignora deliberadamente en todas sus versiones recientes; no hay solución por código. Se deja como está

**Login con Google en el APK de Android**
- Añadido `intent-filter` con esquema `com.micuadrilla.app` en `AndroidManifest.xml` para que Android intercepte la redirección de vuelta
- `AuthService.signInWithGoogle()`: en nativo usa `com.micuadrilla.app://login` como `redirectTo` en vez de la URL web
- `AppComponent`: escucha `appUrlOpen` de Capacitor; cuando llega el deep link extrae el `?code=` y llama a `supabase.auth.exchangeCodeForSession()` directamente (en el WebView nativo `window.location` no cambia, así que supabase-js no detecta el código automáticamente)
- Añadir en Supabase → Authentication → URL Configuration → Redirect URLs: `com.micuadrilla.app://**`

### 📍 Estado actual
> Compila y pasa el lint. Login funcionando en web y en APK. Barra de autocompletado de Chrome Android sin solución por código.

---

## [0.1.0] — 2026-11-07 · Sesión 1: Scaffolding inicial

### ✅ Hecho
- Definición completa del dominio de negocio (pasos, trabajaderas, costaleros, ensayos, asistencia)
- Decisiones de arquitectura:
  - Angular 22 + Ionic 9 + Capacitor 8
  - Supabase como backend (Auth + DB)
  - Auth con Google OAuth via Supabase
  - AdMob para monetización (banners no intrusivos)
  - Firebase Analytics
  - Estrategia PWA primero → Android después
- Creación del proyecto con `ionic start` (plantilla blank)
- Configuración del `capacitor.config.ts` (appId: `com.micuadrilla.app`)
- Instalación de dependencias base:
  - `@supabase/supabase-js@2.50.5`
  - `@capacitor/android` y `@capacitor/ios` (v8)
- Estructura de carpetas del proyecto (`core`, `shared`, `features`)
- Modelos TypeScript completos en `src/app/core/models/index.ts`
- Creación de `CONTEXT.md` (documento vivo del proyecto)
- Creación de `CHANGELOG.md` (este archivo)

### 📍 Estado actual
> **Scaffolding completado.** El proyecto arranca pero no tiene pantallas funcionales todavía.
> Siguiente paso: configurar entornos (Supabase keys), servicio de autenticación y pantalla de login.

### ⏭️ Próxima sesión
- [ ] Crear cuenta en Supabase y obtener URL + anon key
- [ ] Configurar `environment.ts` con las claves
- [ ] Crear esquema de base de datos en Supabase (tablas, RLS policies)
- [ ] Servicio de autenticación (`AuthService`) con Google OAuth
- [ ] Pantalla de login
- [ ] Guard de autenticación para rutas protegidas

---

## [0.2.0] — 2026-11-07 · Sesión 2: Maquetación y sistema de temas

### ✅ Hecho
- Sistema de 3 temas visuales con CSS custom properties:
  - **Cofrade Clásico**: fondo oscuro, dorado, solemne
  - **Moderno Cofrade**: blanco, morado, elegante
  - **Bold & Clean**: burdeos, negro, funcional
- Sidebar colapsable al estilo GitHub (icono + texto / solo iconos)
  - Responsive: sidebar lateral en escritorio/tablet, barra superior en móvil
  - Selector de tema integrado en el sidebar
- Mock data service con datos de ejemplo (3 pasos, 4 trabajaderas, 10 costaleros, 4 ensayos)
- Pantallas implementadas con diseño completo:
  - **Lista de pasos**: grid de cards con color del paso, stats rápidas
  - **Detalle del paso**: hero, tabs (trabajaderas/ensayos/equipo), costaleros por trabajadera
  - **Pase de lista**: lista de costaleros con botones presente/ausente/justificada, resumen en tiempo real
- Routing completo con lazy loading
- Campo `color` añadido al modelo `Paso`

### 📍 Estado actual
> **Maquetación completa navegable.** Puedes ver los 3 temas, navegar entre pantallas y simular el pase de lista. Sin conexión a base de datos real todavía.
> Accede en: `http://localhost:8100`

### ⏭️ Próxima sesión (opciones)
- [ ] Elegir tema definitivo y refinar diseño ✅ Hecho en sesión 3
- [ ] Crear cuenta en Supabase y configurar backend
- [ ] Pantalla de nuevo paso / formulario de costaleros

---

## [0.3.0] — 2026-11-07 · Sesión 3: Tema definitivo — Cofrade Clásico

### ✅ Hecho
- Tema **Cofrade Clásico** elegido como definitivo
- Eliminados los temas Moderno Cofrade y Bold & Clean
- Variables CSS refinadas y ampliadas:
  - Nueva paleta de fondos en capas (`--mc-bg`, `--mc-bg-surface`, `--mc-bg-card`, `--mc-bg-elevated`)
  - Sombras específicas incluida `--mc-shadow-gold`
  - Colores de estado con variantes sutiles (`--mc-success-subtle`, etc.)
- Sidebar rediseñado:
  - Logo con llama dorada y subtítulo "Semana Santa"
  - Barra indicadora lateral en ítem activo (al estilo GitHub)
  - Punto indicador cuando está colapsado
  - Avatar con gradiente dorado en el footer
  - Adaptación móvil como barra superior fija
- Clases utilitarias globales: `.btn-primary`, `.btn-outline`, `.btn-ghost`, `.mc-card`, `.badge-*`, `.gold-divider`, `.fade-in`
- Animación `fadeIn` global

### 📍 Estado actual
> **Tema definitivo consolidado.** Diseño coherente y refinado en todas las pantallas.
> Siguiente paso: formularios (nuevo paso, añadir costalero) y conexión con Supabase.

### ⏭️ Próxima sesión
- [ ] Crear cuenta en Supabase y obtener credenciales
- [ ] Esquema de base de datos (tablas + RLS)
- [ ] Pantalla de login con Google
- [ ] Formulario de nuevo paso
- [ ] Formulario de añadir costaleros (array)

---

## [0.4.0] — 2026-11-07 · Sesión 4: Mock data completo y navegación entre pasos

### ✅ Hecho
- Campo `persona_id` añadido al modelo `Costalero` para identificar personas reales entre pasos
- Mock data ampliado con los 3 pasos completos:
  - Cristo de la Buena Muerte: 4 trabajaderas, 13 costaleros, 4 ensayos
  - Virgen de la Esperanza: 3 trabajaderas, 10 costaleros, 3 ensayos
  - Gran Poder: 5 trabajaderas, 16 costaleros, 4 ensayos
- Costaleros repetidos entre pasos (5 personas en 2 pasos distintos): Antonio, Manuel, Carlos, Rafael, Pablo
- Asistencias del primer ensayo de cada paso
- Stats de la lista de pasos ahora son dinámicas por paso (costaleros reales, ensayos reales)
- Stat global de "costaleros únicos" (cuenta por persona_id, no por registros)
- Badge "Varios pasos" visible en costaleros que pertenecen a más de un paso
- Nuevo método `getPasosByPersona()` en el servicio para futuro uso en perfil de costalero
- Nuevo método `getResumenAsistencia()` para stats rápidas de ensayo

### 📍 Estado actual
> **3 pasos navegables con datos reales de prueba.** Puedes ver la lista, entrar en cada paso, ver sus trabajaderas y costaleros, y navegar al pase de lista.

### ⏭️ Próxima sesión
- [ ] Crear cuenta en Supabase y obtener credenciales
- [ ] Esquema de base de datos en Supabase (tablas + RLS policies)
- [ ] Pantalla de login con Google OAuth
- [ ] Formulario de nuevo paso
- [ ] Formulario de añadir costaleros en array

---

## [0.5.0] — 2026-11-08 · Sesión 5: Identidad de personas, formularios y listado global

### ✅ Hecho
- **PersonasService** nuevo: catálogo global de personas únicas con UUID real como `persona_id`
  - UUIDs fijos en el mock (formato `a1b2c3d4-0001-0000-0000-XXXXXXXXXXXX`)
  - Métodos: `buscar()` (autocompletar), `buscarPorTelefono()`, `getDuplicados()`, `crearPersona()`, `actualizarPersona()`, `fusionar()`
- **Teléfono** como identificador humano único de persona
- **Formulario nuevo costalero** (`/pasos/:pasoId/costaleros/nuevo`):
  - Autocompletar por nombre/apellidos → sugerencias debajo de los campos (no flotando encima)
  - Badge "vinculado" al seleccionar una sugerencia
  - Validación de duplicado al salir del campo teléfono:
    - Teléfono exacto de otra persona → alerta roja con "¿Es la misma persona?"
    - Nombre similar con teléfono distinto → alerta amarilla
  - Campos específicos del paso: trabajadera, calzo (decimal), aspirante
- **Listado global de costaleros** (`/costaleros`):
  - Ordenado alfabéticamente por nombre (A→Z)
  - Buscador por nombre, teléfono o alias
  - Alerta amarilla si hay duplicados detectados + filtro "Ver duplicados"
  - Badge "X pasos" en costaleros que participan en varios
  - Botón lápiz para editar datos personales
  - Personas sin paso asignado (Bernardo Ruiz, Esteban Campos) visibles en el listado
- **Formulario editar costalero** (`/costaleros/:id/editar`):
  - Edita nombre, apellidos, teléfono y alias
  - Cambio de teléfono valida que no coincida con otra persona
  - Cambios afectan a todos los pasos del costalero
- **Formulario nuevo paso** (`/pasos/nuevo`):
  - Wizard en 2 pasos: datos del paso → ensayos
  - Campos: nombre*, hermandad, nº trabajaderas, costaleros/trabajadera, color (paleta + personalizado), fecha procesión
  - Paso 2: array dinámico de ensayos con nombre, fecha y lugar
- **Modelo actualizado**: `persona_id` UUID, `activo` en costalero, `capacidad_trabajadera` en paso, `calzo_cm` decimal, `capacidad` eliminado de trabajadera
- Dos costaleros sin paso asignado añadidos al mock (Bernardo y Esteban)

### 📍 Estado actual
> **Formularios de nuevo paso, nuevo costalero y edición funcionando con mock data.**
> Navegación completa entre todas las pantallas implementadas.
> Siguiente gran bloque: conectar Supabase (auth + base de datos real).

### ⏭️ Próxima sesión
- [ ] Crear cuenta en Supabase y obtener credenciales (URL + anon key)
- [ ] Esquema SQL en Supabase (tablas personas, pasos, trabajaderas, costaleros, ensayos, asistencias + RLS)
- [ ] Pantalla de login con Google OAuth via Supabase
- [ ] Guard de autenticación para rutas protegidas
- [ ] Reemplazar mock data por llamadas reales a Supabase

---

## [0.6.0] — 2026-11-08 · Sesión 6: Costalero en el paso, ensayos y edición del paso

### ✅ Hecho
- **Pantalla del costalero dentro de un paso** (flecha del detalle): datos personales de solo lectura con botón al editor global; datos del paso editables (trabajadera, calzo, aspirante, baja, notas)
- **Bajas**: los costaleros de baja se ven apagados con etiqueta "Baja" al final de su trabajadera; no cuentan en totales. Al quitar la baja se borra el motivo
- **Listado global**: solo muestra los pasos donde la persona está activa
- Corregido: nombre/apellidos/teléfono se leen de la **Persona**, así que editar en el listado global se refleja en todos los pasos
- Selector de trabajadera sin "(referencia)" ni "(+X cm)"; "Calzo: 0 cm" en lugar de "Referencia"
- **Próximo ensayo**: ahora es el más cercano por fecha, con fecha local, ignorando cancelados
- **Ensayos**: crear, editar, borrar (con confirmación) y marcar como **cancelado** (con motivo). Lista ordenada por fecha
- **Pase de lista**: nota para ausentes y justificados; el botón **ya guarda** la asistencia; corregida la etiqueta de trabajadera (salía "Te1"/"Tp3")
- **Editar paso**: nombre, hermandad, color, fecha de procesión, costaleros por trabajadera, nº de trabajaderas (− / +), diferencia de altura de cada trabajadera y **reordenar con flechas**. Al quitar una trabajadera con costaleros se pregunta a cuál se mueven
- Corregido: la **fecha de procesión** del formulario de nuevo paso no se guardaba
- Quitado el botón "Compartir" del detalle del paso
- `CONTEXT.md` actualizado (personas, bajas, ensayos cancelados, orden de trabajaderas, idea de invitación por WhatsApp)
- **La fecha del ensayo es obligatoria** (formulario de ensayo y ensayos del formulario de nuevo paso). En el nuevo paso, "Ahora no, añadir más tarde" crea el paso sin ensayos y descarta las filas a medias
- Migrada la inyección por constructor a `inject()` en todos los componentes de `src/app` (esquema oficial `ng generate @angular/core:inject`), para quitar el aviso del editor
- Migradas todas las plantillas de `*ngIf`/`*ngFor` (obsoletos en Angular 22) a la sintaxis nueva `@if`/`@for` con el esquema oficial `ng generate @angular/core:control-flow`

### 🧪 Pruebas pendientes de revisar
Cosas hechas pero **no comprobadas todavía en el navegador**. Marcar al probarlas:
- [ ] Editar paso (Cristo): reordenar trabajaderas con las flechas, guardar y comprobar que los costaleros y la diferencia de altura siguen con su trabajadera
- [ ] Editar paso: bajar de 4 a 3 trabajaderas y comprobar que el aviso mueve los costaleros a la trabajadera elegida
- [ ] Marcar un ensayo como cancelado y comprobar que "Próximo ensayo" salta al siguiente
- [ ] Pase de lista: escribir una nota a un ausente, guardar, salir y volver a entrar; la nota se conserva
- [ ] Intentar guardar un ensayo sin fecha (formulario de ensayo y nuevo paso): debe mostrar "La fecha es obligatoria"
- [ ] Nuevo paso: "Ahora no, añadir más tarde" crea el paso sin ensayos
- [ ] Comprobar que el aviso de `inject()` ya no aparece en el editor
- [ ] Comprobar que los avisos de `ngIf`/`ngFor` obsoletos ya no aparecen en el editor
- [ ] Recorrer todas las pantallas tras la migración a `@if`/`@for` y comprobar que se ven igual: lista de pasos, detalle (las 3 pestañas), editar paso, formularios de costalero y de ensayo, pase de lista, listado de costaleros y sidebar

### 📍 Estado actual
> Toda la gestión de un paso funciona con datos de prueba: crear/editar paso, trabajaderas, costaleros, bajas, ensayos y pase de lista. Falta Supabase, login y el apartado Equipo.

### ⏭️ Próxima sesión
- [ ] Conectar Supabase (cuenta, esquema SQL, RLS) y sustituir los datos de prueba
- [ ] Login con Google + guard de rutas
- [ ] Equipo: invitación por enlace de WhatsApp y permisos
- [ ] Fusionar duplicados desde el listado global

---

## [0.7.0] — 2026-11-09 · Sesión 7: Pantalla de Ensayos y pase de lista sin marcar

### ✅ Hecho
- **Pase de lista**: todos los costaleros parten **sin marcar** (antes todos eran "ausente"). Pulsar de nuevo el botón activo lo desmarca; nuevo contador "Sin marcar"; se puede guardar con gente sin marcar y avisa de cuántos quedan; los sin marcar no se guardan
- **Listado de costaleros**: quitada la etiqueta "sin incidencias"; solo se muestran avisos cuando hay algo que avisar ("a revisar" si hay duplicados)
- **Pantalla de Ensayos** (menú lateral → `/ensayos`, antes redirigía a Mis Pasos):
  - Todos los ensayos de todos los pasos, con el paso y su color
  - Por defecto **Futuros** (hoy incluido, del más cercano al más lejano); filtros **Futuros / Pasados / Todos**, por paso y por rango de fechas desde-hasta. Los pasados van del más reciente al más antiguo
  - Cancelados apagados, como los costaleros de baja
  - Ensayos pasados con la lista **pendiente** (nadie marcado → "Sin pasar lista"; algunos costaleros activos sin marcar → "Lista incompleta"): etiqueta en la fila y un aviso arriba (solo si hay alguno) que filtra esos ensayos. Una lista a medias cuenta como pendiente
  - Crear ensayo desde aquí eligiendo el paso, y editar con el lápiz; al terminar se vuelve a esta pantalla
- Datos de prueba nuevos: ensayos pasados (uno con lista completa, uno sin lista y uno con la lista a medias), uno cancelado y uno **de hoy**
- Corregido: al pulsar "Pasar lista" desde la pantalla de Ensayos, **volver** lleva de vuelta a Ensayos (antes llevaba al detalle del paso). Desde el detalle del paso, volver lleva a su pestaña Ensayos
- Utilidad `origenInterno()` (`core/utils/navegacion.ts`) para validar la ruta de origen que viaja en la URL
- Utilidad `hoyLocal()` compartida (`core/utils/fechas.ts`)
- Apuntado en `CONTEXT.md`: decidir cómo tratar años/temporadas, y que las fechas salgan en español

### 🧪 Pruebas pendientes de revisar
- [ ] Pase de lista: al entrar, ningún botón marcado y contador "Sin marcar" igual al total
- [ ] Pase de lista: marcar a un costalero y pulsar otra vez el mismo botón lo deja sin marcar
- [ ] Pase de lista: guardar con gente sin marcar funciona y muestra "Quedan N sin marcar"; al volver a entrar, los sin marcar siguen sin marcar
- [ ] Listado de costaleros: ya no aparece "sin incidencias"
- [ ] Menú lateral → Ensayos abre la pantalla nueva (ya no te lleva a Mis Pasos)
- [ ] Por defecto salen solo los futuros, y el primero es "Ensayo de hoy" con la etiqueta "Hoy"
- [ ] Filtro Pasados: salen del más reciente al más antiguo; el cancelado (Esperanza, lluvia) sale apagado
- [ ] El aviso "2 ensayos pasados pendientes de pasar lista" aparece; "Ensayo de trabajaderas" (Cristo) sale con "Sin pasar lista" y "Ensayo de presentación" (Gran Poder) con "Lista incompleta". El "Ensayo de costal" (Cristo, lista completa) y el cancelado de la Esperanza no cuentan
- [ ] Al pulsar el aviso, se enseñan solo esos dos ensayos
- [ ] Rango de fechas y filtro por paso funcionan, y "Limpiar filtros" vuelve a Futuros
- [ ] Nuevo ensayo desde esta pantalla: pide el paso, crea el ensayo y vuelve a la pantalla de Ensayos
- [ ] Editar un ensayo desde esta pantalla y volver a ella
- [ ] Pasar lista a "Ensayo de trabajaderas" (todos los costaleros) y completar la de "Ensayo de presentación": el aviso baja a 0 y desaparece
- [ ] Desde la pantalla de Ensayos, "Pasar lista" y luego volver lleva a Ensayos; desde el detalle del paso, volver lleva a la pestaña Ensayos de ese paso

### 📍 Estado actual
> La gestión de ensayos está completa con datos de prueba: por paso y de forma general. Falta Supabase, login, el apartado Equipo y decidir lo de los años/temporadas.

### ⏭️ Próxima sesión
- [ ] Decidir qué hacer con los enlaces **Trabajaderas** y **Auxiliares** del menú lateral (hoy no llevan a ninguna pantalla: redirigen a Mis Pasos). Ver detalle en `CONTEXT.md`
- [ ] Decidir cómo tratar años/temporadas
- [ ] Fechas y meses en español
- [ ] Conectar Supabase (cuenta, esquema SQL, RLS) y sustituir los datos de prueba
- [ ] Login con Google + guard de rutas
- [ ] Equipo: invitación por enlace de WhatsApp y permisos

---

## [0.8.0] — 2026-11-09 · Sesión 8: Duplicados, relevos, APK de Android y datos de prueba

### ✅ Hecho
- **Fechas y meses en español** en toda la app (idioma `es` registrado en `app.module.ts`)
- **Duplicados de costaleros** (listado global): asistente de dos preguntas, "¿son la misma persona?" y "¿cuál es el correcto?". Si es la misma, la ficha elegida absorbe los pasos y la asistencia de la otra (`MockDataService.fusionarPersonas`); si no, se deja de avisar de ese caso. Dos parejas de duplicados de prueba (Antonio García Pérez, Andrés Medina Ríos)
- **Trabajaderas de los pasos**: Cristo 10 de 6, Esperanza 7 de 5, Gran Poder 7 de 6. Dos pasos nuevos de prueba: **Cristo del Perdón** y **Virgen de la Alegría** (4×3)
- **Relevos** (pestaña nueva del paso). Detalle completo en `CONTEXT.md`:
  - De 2 a 20 relevos; Salida, Relevo 1, 2... y Entrada. Al reducir se quitan los de en medio; al aumentar se añaden antes de la Entrada, con aviso en ambos casos
  - Cuadrícula de la parihuela (filas = trabajaderas), calles de inicio y fin, nota si va en una trabajadera que no es la suya, copiar el anterior, vaciar
  - **Sugerir relevo** (sin IA): quien no hace la Salida hace la Entrada; trabajaderas dobladas = cambio completo; menos relevos hechos, descanso, mejor asistencia, menos pasos que saca y azar. Cada costalero mantiene su puesto durante toda la procesión
  - **Asistencia a ensayos** discreta en cada casilla y en el selector de costalero
  - Pestaña **"Relevos (nuevo)"** (prueba): todos los relevos a la vez con acciones por icono, en vista Cuadrícula o Fila deslizante. Convive con la anterior para compararlas
  - Ventana de selección de costalero compartida (`SelectorCostaleroComponent`): quien ya está en el puesto sale en la lista con el mismo tamaño que los demás, más suave y con una línea de color en el borde
- **Datos de prueba**: relevos de ejemplo en los pasos 2 a 5 (Cristo sin relevos a propósito), costaleros extra y **ensayos con listas pasadas en todos los pasos** (completas y a medias)
- **App de Android (APK de pruebas)**: JDK 21 + Android SDK instalados, proyecto `android/` creado con Capacitor y APK `mi-cuadrilla.apk`. Cómo generarlo, en `CONTEXT.md`
  - Zona segura: la barra superior y el contenido respetan la barra de estado y la de gestos; botones del menú de 44 px; iconos claros en la barra de estado
  - **Botón atrás** del móvil: cierra la ventana abierta, vuelve a la pantalla anterior y, en Mis Pasos, pregunta "¿Salir de la aplicación?"
  - La barra de pestañas de un paso **se desliza** en el móvil
- **Decisiones**: cada capataz ve solo su propio catálogo de costaleros; un auxiliar puede añadir a su nómina a un costalero de un paso donde es auxiliar escribiendo su nombre (copia, sin que el dueño pueda prohibirlo); se premia primero la asistencia y después los pasos que saca; el menú del móvil se queda arriba

### 🐛 Problemas conocidos
- `npm run build` (producción) **falla** por el límite de 4 kB de estilos por componente (`anyComponentStyle`); para el APK se usa el build de desarrollo. Hay que resolverlo antes de publicar en Google Play
- `ng test` no arranca ("no se encuentra `vitest`") aunque está instalado. La lógica de relevos se comprobó con scripts temporales fuera del proyecto
- Todo lo de esta sesión está **sin commit** en git; la carpeta `android/` tampoco está versionada

### 🧪 Pruebas pendientes de revisar
- [ ] Duplicados: las dos parejas de prueba se resuelven bien (fusionar a los Antonios, descartar a los Andrés) y el aviso desaparece
- [ ] Relevos: Virgen de la Alegría (A, B, A, B) con cada costalero siempre en el mismo puesto
- [ ] Relevos: Cristo del Perdón, con la asistencia visible, y confirmar si lo que se veía era el caso de la trabajadera 1 (pregunta 12 de `CONTEXT.md`)
- [ ] Pestaña "Relevos (nuevo)": comparar con la anterior y decidir cuál se queda
- [ ] Móvil: menú deslizable de pestañas, botón atrás y alerta de salida, selector de costalero
- [ ] Ensayos: las listas a medias salen como "Lista incompleta" y las completas no

### 📍 Estado actual
> La parte de relevos funciona con datos de prueba y hay dos versiones de la pantalla para elegir. La app ya se puede probar en el móvil con un APK. Sigue sin haber Supabase, login ni Equipo.

### ⏭️ Próxima sesión
- [ ] Tomar las decisiones de duplicados **de dos en dos** (grupos de 3 o más fichas del mismo nombre)
- [ ] Decidir qué pestaña de relevos se queda y borrar la otra
- [ ] Responder las preguntas abiertas de `CONTEXT.md` (relevos, sugerencia, trabajaderas dobladas)
- [ ] Resolver el build de producción (límites de estilos)
- [ ] Hacer commit de lo hecho; decidir si `android/` se versiona
- [ ] Conectar Supabase, login con Google y Equipo (invitación por WhatsApp + permisos)

---

## [0.9.0] — 2026-11-10 · Sesión 9: Limpieza de menú, versión e icono

### ✅ Hecho
- Menú lateral: quitado "Trabajaderas" (y la carpeta vacía `features/trabajaderas`) y el subtítulo "Semana Santa" del logo
- Título de la pestaña del navegador: "Mi Cuadrilla" (antes "Ionic App")
- Detalle del paso: flechas a los lados de la barra de pestañas cuando hay más pestañas ocultas (solo aparecen si hace falta)
- Versión visible en el menú lateral (`vX.Y.Z`), leída de `package.json` (`src/app/core/constants/version.ts`). `package.json` pasa a 0.9.0
- Icono nuevo: **llamador del Gran Poder** (dorado sobre fondo oscuro). Fuentes en `resources/*.svg`, generado para Android (normal, redondo y adaptativo), PWA (`manifest.webmanifest`) y favicon SVG. Variantes descartadas y foto de referencia en `resources/variantes/`
- Icono más grande y centrado: en `icon-only.svg` el dibujo pasa de ocupar el 63 % al 82 % del ancho (escala 1,3) y en `icon-foreground.svg` (adaptativo) la escala sube de 0,7 a 0,75, sin salirse de la zona segura. Regenerados Android, PWA y favicon
- Arreglo: la flecha derecha de las pestañas del detalle del paso ya se ve desde el principio (antes solo salía tras tocar la barra, porque se calculaba antes de que cargaran los iconos). Ahora se recalcula con un `ResizeObserver`
- APK de pruebas regenerado con todo lo anterior (`android\app\build\outputs\apk\debug\mi-cuadrilla.apk`)

### 💬 Decisiones
- Publicación: Google Play (25 $ únicos) y App Store (99 $/año) no tienen vía gratuita; de momento se prueba con APK y PWA. Cuenta de desarrollador: Gmail `enriqueprogrammer`; nombre público por decidir. Detalle en `CONTEXT.md`

### 📍 Estado actual
> Para regenerar iconos: ver `CONTEXT.md` (sección "Icono de la app"). El APK ya incluye el icono nuevo; falta probarlo en el móvil.

### ⏭️ Pendiente
- [ ] Guardar la vista "en fila" de los relevos de cada paso (cuando haya base de datos)

---

## [0.17.0] — 2026-12-03 · Sesión 17: Login, permisos de auxiliares, pantalla de auxiliares y borrar costalero

### ✅ Hecho

**Login con PKCE corregido**
- `signInWithGoogle()` ahora redirige a `/login` en vez de `/pasos`, para que `supabase-js` procese el `?code=` en una ruta sin guard
- `LoginPage` escucha `onAuthStateChange`: mientras espera el primer evento muestra una pantalla de carga (icono de la app + spinner dorado) en vez del formulario, eliminando el parpadeo. Cuando llega la sesión navega a `/pasos`; cuando llega sin sesión muestra el formulario normal
- Roto el ciclo de dependencias `PasosRepository → EquipoRepository → PasosRepository`: `EquipoRepository` ya no inyecta `PasosRepository`; quien necesita `recargar()` tras `aceptarInvitacion` o `salirDelPaso` lo hace en su propio componente (`InvitacionPage` y `EquipoPasoComponent`)

**Permisos de auxiliares (migración 07)**
- Ejecutar `supabase/migracion-07-permisos-auxiliares.sql` en Supabase antes de usar esta versión
- Probado con dos cuentas: crear enlace con permisos, aceptar, verificar restricciones por área
- Bug corregido: marchas y calles usaban `[hidden]` (el elemento seguía en el DOM y era interactivo); cambiado a `@if` en el template y guardas en los métodos del componente (`anadirMarcha`, `quitarMarcha`, `moverMarcha`, `alternarCalles`, `guardarCalles`)
- Flecha de edición del costalero en la pestaña Trabajaderas oculta si el auxiliar no tiene permiso de costaleros

**Pantalla de auxiliares (`/auxiliares`)**
- Nueva pantalla (`features/auxiliares/pages/lista-auxiliares/`) accesible desde el menú lateral
- Muestra todos los auxiliares de todos tus pasos agrupados por auxiliar; por cada acceso: nombre del paso con su color, chips de permisos activos, botón «Quitar» con confirmación inline
- El ítem «Auxiliares» del menú **solo aparece si tienes al menos un auxiliar**: `MockDataService.tieneAuxiliares` (boolean), calculado al arrancar con una consulta de count a `paso_miembros`; se resetea a `false` al cerrar sesión

**Borrar costalero del catálogo global**
- Botón de papelera junto al lápiz en cada ficha del listado de costaleros
- Confirmación inline con aviso de cuántos pasos perderá (asistencias y puestos de relevo incluidos)
- `CostalerosRepository.eliminarPersona()`: borra primero los registros de costalero en Supabase (en cascada sus asistencias y puestos), luego la persona; actualiza la memoria
- `PersonasService.eliminar()`: nuevo método que filtra la persona de la lista en memoria

### 📍 Estado actual
> Compila y pasa el lint. Pendiente de probar en producción tras el push.

---

## [0.16.0] — 2026-12-03 · Sesión 16: Permisos de auxiliares

### ✅ Hecho
- **Migración 07** (`supabase/migracion-07-permisos-auxiliares.sql`): cinco columnas boolean en `paso_miembros` e `invitaciones` (`perm_costaleros`, `perm_lista`, `perm_relevos`, `perm_calles_marchas`, `perm_eventos`), todas `false` por defecto. Nuevas funciones RPC: `crear_invitacion` acepta ahora un parámetro JSON con los permisos iniciales; `aceptar_invitacion` los copia a `paso_miembros`; `actualizar_permisos` para cambiarlos después; `mis_permisos` para que la app los lea al cargar; `miembros_del_paso` devuelve ahora también los permisos de cada auxiliar
- **5 permisos por paso** (globales: todos los auxiliares del mismo paso tienen los mismos; la estructura de `paso_miembros` guarda los permisos por fila, listo para permisos individuales en el futuro con solo cambiar la UI):
  - **Costaleros**: añadir y editar costaleros del paso
  - **Pase de lista**: pasar lista de asistencia en los ensayos
  - **Relevos**: colocar, sugerir, vaciar y copiar relevos; cambiar el número de relevos
  - **Calles y marchas**: editar calles de inicio/fin y marchas de cada relevo
  - **Eventos**: crear y editar eventos
- **Modelos** (`core/models/index.ts`): nueva interfaz `PermisosAuxiliar` y constante `PERMISOS_NINGUNO`
- **MockDataService**: nuevo mapa `permisosAuxiliar` (por `paso_id`), nuevo método `permisosPaso()` (devuelve todos activos si es dueño, los del mapa si es auxiliar)
- **PasosRepository**: carga los permisos de los pasos donde el usuario es auxiliar al arrancar (`equipo.misPermisos()` en paralelo), los guarda en `mock.permisosAuxiliar`
- **EquipoRepository**: nuevo método `crearInvitacion(pasoId, permisos)` (pasa los permisos a la función RPC), `miembros()` devuelve los permisos de cada auxiliar, nuevo método `actualizarPermisos()`, nuevo método `misPermisos()`
- **EquipoPasoComponent**: rediseñado. Al crear el enlace, el capataz elige los permisos con checkboxes (con etiqueta y descripción de cada uno). Si ya hay auxiliares, los permisos del nuevo enlace se precargan iguales a los actuales. El enlace activo muestra sus permisos como chips. Cada auxiliar muestra sus permisos como chips y tiene un botón «Cambiar permisos» que abre un panel de edición inline; «Guardar» llama a `actualizarPermisos` y actualiza la memoria. Para el auxiliar, el texto ya no dice «Puedes añadir costaleros, pasar lista...» (porque depende de los permisos)
- **TableroRelevosComponent**: dos nuevos `@Input`: `puedeRelevos` y `puedeCallesMarchas`. Los botones de sugerir, copiar, vaciar, cambiar nº de relevos y los puestos vacíos respetan `puedeRelevos`; los botones de calles, edición de marchas y añadir marchas respetan `puedeCallesMarchas`. `soloLectura` sigue bloqueando todo (pasos históricos)
- **DetallePasoPage**: calcula `permisos` con `mock.permisosPaso()` al cargar; los propaga al tablero de relevos (`puedeRelevos`, `puedeCallesMarchas`) y condiciona los botones «Añadir costalero», «Nuevo evento», «Editar evento» y el enlace a la ficha del costalero
- **PaseListaPage**: `soloLectura` se activa también si el auxiliar no tiene el permiso `lista`

### 📍 Estado actual
> Compila y pasa el lint. **Pendiente de ejecutar `migracion-07-permisos-auxiliares.sql`** en Supabase y probar con dos cuentas.

### ⏭ Pendiente
- [ ] Ejecutar `supabase/migracion-07-permisos-auxiliares.sql` en Supabase (SQL Editor)
- [ ] Probar con dos cuentas: crear enlace con permisos, aceptar, verificar que cada área funciona según el permiso y que el capataz puede cambiarlos

---

## [0.15.0] — 2026-12-02 · Sesión 15: Verificación y puesta al día

### ✅ Hecho
- Confirmado que todas las migraciones (01 a 06) están ejecutadas en Supabase
- Probado el flujo completo en producción (https://mi-cuadrilla.pages.dev): login, pasos, costaleros, eventos, pase de lista y relevos
- **Sistema de equipo/auxiliares probado con dos cuentas de Google**: invitación por enlace, aceptación, permisos de auxiliar y restricciones del trigger `pasos_limitar_auxiliar`

### 📍 Estado actual
> Todo en producción y funcional. No queda nada pendiente de las sesiones anteriores.

---

## [0.14.0] — 2026-12-01 · Sesión 14: Pantalla de perfil y despliegue en producción

### ✅ Hecho
- **Pantalla de perfil** (`/perfil`, `features/auth/pages/perfil/perfil.page`): muestra la foto de Google (o las iniciales en un círculo dorado si no hay foto), nombre, email y la etiqueta «Cuenta de Google» con el logotipo en color. Botón «Cerrar sesión» con confirmación (mismo comportamiento que el del sidebar). Flecha «volver» fija hacia «Mis Pasos». Versión de la app al pie
- Ruta `/perfil` añadida al `app-routing.module.ts` (antes redirigía a `Mis Pasos`)
- Ruta `/perfil` añadida al mapa `rutaPadre` de `core/utils/navegacion.ts` (el botón atrás del móvil vuelve a «Mis Pasos»)
- **Despliegue en producción:** la app está publicada en **https://mi-cuadrilla.pages.dev** (Cloudflare Pages, plan gratuito). `urlPublica` actualizada en `environment.prod.ts`. Supabase (Site URL y Redirect URLs) y Google Cloud (Orígenes autorizados) actualizados con la nueva URL
- Script `build:pages` en `package.json` (`npm install && ng build --configuration production`) para que Cloudflare instale las dependencias de Linux antes de compilar
- Cada push a `main` lanza un nuevo despliegue automático en Cloudflare

### 📍 Estado actual
> La app está en producción en **https://mi-cuadrilla.pages.dev**. El login con Google funciona. La pantalla de permisos de Google muestra el dominio de Supabase (pendiente de dominio propio para arreglarlo, no urgente).

### ⏭ Pendiente
- [ ] Probar el flujo completo en producción (crear paso, costaleros, pase de lista, relevos)
- [ ] Probar los enlaces de invitación de auxiliares con dos cuentas

---



### ✅ Hecho
- **Configuración externa (hecha a mano):** proyecto en Google Cloud con cliente OAuth «Aplicación web» (URI de redirección `https://acuxcxgxbficqcbjgwyw.supabase.co/auth/v1/callback`, origen JavaScript `http://localhost:8100`); proveedor Google activado en Supabase (Authentication → Providers) con el ID y el secreto de cliente; Site URL `http://localhost:8100` y Redirect URL `http://localhost:8100/**` en Supabase (Authentication → URL Configuration)
- `AuthService` (`core/services/auth.service.ts`): cliente de Supabase con flujo PKCE, `signInWithGoogle()` (vuelve a `/pasos`), `signOut()` y `getSession()`
- `authGuard` (`core/guards/auth.guard.ts`): sin sesión manda a `/login`. Protege todo el layout principal
- Página de login (`features/auth/pages/login`) con el botón «Entrar con Google» y el logotipo de Google a color (SVG en línea), estilo del botón oficial (fondo blanco, borde gris)
- **Diseño del login con el tema Cofrade Clásico:** fondo oscuro con resplandor dorado y trama de rombos muy tenue, tarjeta, logotipo de la app (`assets/icon/favicon.svg`) en un marco dorado que sobresale, título en serif dorado con separador de rombo, lema, tres ventajas y nota sobre el uso de la cuenta de Google. Usa las variables `--mc-*` con valores de respaldo, animación de entrada (se desactiva con «reducir movimiento») y foco visible en el botón
- Ruta `/login` fuera del layout principal
- **Fase 1 de Supabase: pasos y trabajaderas.** Se sigue el orden real del capataz: primero crear el paso, luego los ensayos (fase 2) y, tras la igualá, los costaleros (fase 3). Después irán asistencias y relevos.
  - `PasosRepository` (`core/services/pasos.repository.ts`): lee y escribe `pasos` y `trabajaderas` en Supabase. Las pantallas siguen leyendo de forma síncrona de `MockDataService`, que ahora hace de caché en memoria: se llena al entrar (`authGuard`), cada operación escribe primero en Supabase y solo si sale bien actualiza la caché, y al cerrar sesión se vacía (otra cuenta no ve datos ajenos)
  - Conectado: **crear paso** (paso + trabajaderas; si fallan las trabajaderas se borra el paso), **editar paso** (borra las trabajaderas quitadas y guarda todas las demás de una vez, porque el número de trabajadera es único y al reordenar se intercambian), **pasar a histórico / reabrir** y **copiar paso** (paso y trabajaderas)
  - Cada cuenta **empieza vacía**: ya no se cargan los datos de prueba (`MockDataService.vaciar()` al arrancar, y se quita la siembra de relevos de prueba). El código de los datos de prueba sigue en el repositorio, sin usarse
  - Pantallas de guardar: botones bloqueados mientras se guarda y aviso «No se pudo guardar…» si falla. Si no se pueden cargar los datos al entrar, el login avisa
  - Las trabajaderas nuevas del editor usan `crypto.randomUUID()` como id desde el borrador
- **Fase 2 de Supabase: ensayos.** `EnsayosRepository` (`core/services/ensayos.repository.ts`) guarda, edita y elimina ensayos en Supabase, con el mismo esquema que los pasos (caché en memoria; escribe primero en la base y, si sale bien, actualiza la caché). Los ensayos se cargan al entrar junto con los pasos. Conectado: crear ensayos al crear el paso (todos de una vez; si fallan se deshace el paso recién creado con `PasosRepository.eliminarPaso()` para no dejarlo a medias), crear, editar, cancelar y eliminar desde el formulario de ensayo, y copiar ensayos al copiar un paso (sin fecha). Botones bloqueados mientras se guarda y aviso de error si falla. **Las asistencias (pase de lista) siguen solo en memoria** hasta su fase
- **Eventos: tipo «Ensayo» u «Otros».** La pestaña «Ensayos» pasa a llamarse **«Eventos»** (también en el menú, la pantalla `/ensayos`, los botones «Nuevo evento» y los textos) para que quepan igualás, convivencias, retranqueos y cualquier fecha de cara a la Semana Santa. Cada evento tiene un desplegable **«Tipo de evento»** (`SelectorTipoEventoComponent`): **Ensayo (se pasa lista)** o **Otros (sin pasar lista)**, con un texto que explica qué significa la opción elegida. Se puede cambiar al editar. Un evento «Otros» sale en la agenda con la etiqueta «Otros», pero **no tiene botón de pasar lista** (si se abre su lista a mano, vuelve a la agenda del paso), **no cuenta** en «Ensayos totales», en el nº de ensayos de cada paso ni en las estadísticas, y **no entra en el reparto de relevos** (`pasaLista()` en `core/utils/eventos.ts`). La numeración automática «Ensayo N» solo cuenta los ensayos. «Próximo evento» sí mira todos los tipos. En Supabase: columna `ensayos.tipo` (`'ensayo'` por defecto o `'otros'`); **hay que ejecutar `supabase/migracion-02-tipo-evento.sql`** (ya está en `schema.sql` para proyectos nuevos). Los ensayos que ya existían quedan como «ensayo». Si un ensayo con asistencia pasa a «Otros», sus asistencias se conservan pero dejan de contar; vuelven a contar si se cambia de nuevo a «Ensayo»
- **Notas en los eventos** (por ejemplo, el texto de una charla en la igualá): campo «Notas» (opcional, hasta **10000 caracteres**, con el contador discreto) en el formulario de evento. En la ficha del paso y en la lista de eventos, las tarjetas con notas llevan «Ver notas» / «Ocultar notas» y las muestran respetando los saltos de línea. Se pueden leer también en pasos históricos. **No se copian** al copiar un paso (solo nombre, tipo y lugar). `ContadorCaracteresDirective` funciona ahora también en `<textarea>`. En Supabase: columna `ensayos.notas`; **hay que ejecutar `supabase/migracion-03-notas-evento.sql`** (ya está en `schema.sql`)
- **Fase 3 de Supabase: personas y costaleros.** `CostalerosRepository` (`core/services/costaleros.repository.ts`, con el paso de filas a modelo en `costaleros.mapeo.ts`) guarda en Supabase las **personas** (catálogo), los **costaleros** (registro de una persona en un paso) y las **parejas de duplicados descartadas** (`duplicados_descartados`). Todo se carga al entrar junto con lo demás. Conectado: **añadir costalero** (a una persona nueva se le crea la ficha y el registro; si falla el registro, se borra la ficha para no dejarla suelta; o se vincula a una persona que ya existe), **editar el registro** (trabajadera, calzo, aspirante, baja y notas), **editar los datos de la persona** (nombre, apellidos, teléfono, alias, pasos externos), **«No son la misma persona»** y **fusionar duplicados** (los registros de la ficha sobrante pasan a la correcta, o se borran si ya estaba en ese paso; si falla a medias se vuelve a leer todo y repetir la fusión termina lo que faltara). Botones bloqueados mientras se guarda y aviso de error si falla
  - **Editar paso con costaleros:** una trabajadera no se puede borrar con gente dentro (la base de datos lo impide), así que al guardar el orden es: crear las nuevas con un número provisional, pasar los costaleros de las que se quitan a su destino, borrar las quitadas y guardar todas con su número definitivo (`PasosRepository.guardarPaso`)
  - **Siguen solo en memoria:** las asistencias (pase de lista) y los relevos. Al conectarlos, la fusión de personas tendrá que mover también sus asistencias y asignaciones
- **Una persona solo puede estar una vez en cada paso.** Antes no se comprobaba. Al vincular en «Añadir costalero» a alguien que ya tiene registro en el paso (activo o de baja), sale un aviso con enlace a su ficha (si estaba de baja, para volver a darle de alta), el botón queda bloqueado y las sugerencias lo marcan con «ya está en este paso». En la base de datos, restricción `unique (persona_id, paso_id)` en `costaleros` (si falla por esa causa, la app también lo dice). Una persona de baja conserva su registro: se reactiva, no se crea otro. **Hay que ejecutar `supabase/migracion-04-costalero-unico-por-paso.sql`** (ya está en `schema.sql`); si ya hubiera personas repetidas en un paso, avisa y no cambia nada hasta que se arreglen
- **Pase de lista sin costaleros:** si el paso no tiene costaleros activos, en lugar de la lista vacía con los contadores a cero sale «Todavía no hay costaleros en este paso» con el botón «Añadir costalero» (en un paso histórico, «Este paso no tiene costaleros», sin botón)
- **Fase 5 de Supabase: relevos.** `RelevosRepository` (`core/services/relevos.repository.ts`) guarda en Supabase los **relevos** (orden, calles, marchas) y los **puestos** (quién va en cada puesto de cada relevo, con su nota). Se cargan al entrar. **Diferencia con el resto:** aquí no se espera a Supabase para cambiar la pantalla, porque colocar, intercambiar, sugerir o copiar el anterior son operaciones muy seguidas y a veces mueven decenas de puestos a la vez. `RelevosService` sigue trabajando en memoria y avisa de cada cambio (`cambios$`); 300 ms después `RelevosRepository` guarda solo la **diferencia** con lo último guardado (altas, cambios y borrados), de una en una (si llegan cambios mientras guarda, repite). Si falla, el tablero de relevos muestra un aviso rojo con «Reintentar» (los cambios siguen en pantalla pero se perderían al cerrar). Al cerrar sesión se guarda antes lo pendiente. No se guarda nada hasta haber leído lo de Supabase (para no borrar por error lo que no se ha cargado). Los ids de relevos y puestos son uuid desde que se crean
  - Al **quitar una trabajadera** en «Editar paso» se borran antes los puestos de relevos que estaban en ella (la base de datos no deja borrarla con puestos). Al **fusionar dos fichas** de una persona, los puestos del registro borrado desaparecen con él (en cascada) y se limpian de la memoria
  - **Hay que ejecutar `supabase/migracion-05-relevos-restricciones-diferidas.sql`** (ya está en `schema.sql`): hace «diferidas» las dos restricciones de unicidad de los puestos (un puesto una persona; una persona un puesto) para poder intercambiar a dos costaleros de puesto en una sola operación. **Sin ella, intercambiar daría error de guardado**
  - La sugerencia de relevos usa la asistencia al pase de lista, que **sigue solo en memoria** hasta su fase: al recargar, la sugerencia no tendrá en cuenta las asistencias. Los relevos ya colocados se conservan
- **Diferencia de altura de la trabajadera, editable en el sitio:** en la pestaña Trabajaderas de la ficha del paso, junto a «Diferencia» de cada trabajadera hay un lápiz. Al pulsarlo aparece un campo para escribir los cm (Intro guarda, Esc cancela, admite decimales como 1,5, de 0 a 999) y se guarda al momento en Supabase (`PasosRepository.guardarDiferencia`), sin pasar por «Editar paso». No sale en pasos históricos
- **Apodo entre paréntesis:** en el pase de lista y en el selector de costaleros de los relevos (candidatos y avisos), el nombre lleva el apodo detrás, en gris: «Antonio García Pérez (Toni)». En el selector, el buscador también encuentra por apodo, y el texto emergente de cada puesto del tablero lo incluye. También sale en la lista de costaleros de la pestaña Trabajaderas de la ficha del paso. En las casillas del tablero de relevos se probó y se quitó (demasiado texto para una casilla tan pequeña): solo sale en el texto emergente del puesto. `Costalero` tiene ahora `alias`, que se lee de la ficha de la persona
- **Fase 4 de Supabase: asistencias (pase de lista).** `AsistenciasRepository` (`core/services/asistencias.repository.ts`) guarda la asistencia al pulsar «Guardar asistencia»: crea o actualiza las marcas de la lista y borra las de quienes han quedado «sin marcar» (la nota solo se guarda si no está presente). Primero escribe en Supabase y, si sale bien, actualiza la memoria; si falla, avisa («No se pudo guardar…»), vuelve a leer la lista de ese ensayo y se puede reintentar sin perder lo marcado en pantalla. El botón se bloquea y pone «Guardando…» mientras tanto. Las asistencias se cargan al entrar. **Con esto ya está todo en Supabase** (ya no queda nada solo en memoria) y la sugerencia de relevos vuelve a usar la asistencia tras recargar
  - **Fusionar dos fichas** de una persona: la asistencia del registro sobrante pasa al que se queda (salvo en los ensayos donde este ya tiene la suya) antes de borrarlo
  - **Lectura por lotes:** Supabase devuelve como máximo 1000 filas por petición y no avisa si hay más. Al entrar, las tablas que pueden crecer (ensayos, personas, costaleros, duplicados descartados, relevos, puestos y asistencias) se leen ahora de 1000 en 1000 (`PasosRepository.leerTodo`), para no perder filas cuando haya muchos datos
- **Equipo: auxiliares e invitaciones por enlace — paso 1, base de datos (`supabase/migracion-06-equipo-auxiliares.sql`, ya incluida en `schema.sql`, sección 9).** Decisiones: el enlace lleva una **clave aleatoria de 64 caracteres** (tabla `invitaciones`), no el id del paso; **solo un enlace activo por paso** (hay que anularlo para crear otro), caduca a los 7 días y valen varias personas; abrirlo no da acceso, hay que **aceptar**. Un auxiliar ve y trabaja todo el paso (trabajaderas, eventos, costaleros, pase de lista, relevos); solo el dueño borra el paso, lo pasa a histórico o cambia nombre, hermandad, color y fecha (un auxiliar sí cambia el nº de trabajaderas y su capacidad) — lo hace cumplir un **trigger en la base de datos** (`pasos_limitar_auxiliar`), no solo la pantalla, porque la clave pública permite llamar a la API sin pasar por la app. **Costaleros y catálogo:** un costalero que añade un auxiliar se guarda siempre en el **catálogo del dueño del paso** (función `anadir_costalero`: usa la ficha del dueño, o copia la del auxiliar al catálogo del dueño si no existía, o crea una nueva; reutiliza la existente si coincide nombre, apellidos y teléfono). El auxiliar ve las personas de los costaleros de sus pasos compartidos y puede corregirlas, pero **no recorre el catálogo del dueño**: al escribir un nombre (`buscar_personas`) salen coincidencias de su catálogo y del del dueño (si está en los dos, solo la del dueño), y de las del dueño que no están en ese paso solo se ven nombre, apellidos y apodo (el teléfono, no). Nuevas tablas `paso_miembros` e `invitaciones`; nuevas funciones `es_dueno_paso`, `es_auxiliar_de`, `puedo_ver_persona`, `persona_del_dueno_del_paso`, `crear_invitacion`, `anular_invitacion`, `ver_invitacion`, `aceptar_invitacion`, `miembros_del_paso`, `buscar_personas` y `anadir_costalero`; `es_mi_paso` pasa a «dueño o auxiliar»; reglas nuevas en `pasos`, `personas` y `costaleros`. Sintaxis comprobada con un analizador de Postgres; **sin ejecutar todavía**. Con la migración puesta, la app actual sigue funcionando igual
  - **Paso 2, la app (hecho, pendiente de probar con dos cuentas):** pestaña **«Equipo»** de la ficha del paso (`EquipoPasoComponent`): el capataz crea el enlace de invitación (solo uno activo; si ya hay uno, pide anularlo), lo copia o lo manda por WhatsApp, ve cuándo caduca y lo anula con confirmación; ve a sus auxiliares (nombre, correo, desde cuándo) y los quita con confirmación. El auxiliar ve que lo es y puede **«Salir del paso»**. Pantalla **`/invitacion/:clave`** (`InvitacionPage`): sin sesión recuerda la invitación y pide entrar con Google (al volver, `authGuard` la retoma); con sesión muestra «¿Vas a acceder a este paso? **Aceptar / Rechazar**» con el nombre del paso, la hermandad y quién invita; si el enlace no vale o caducó, lo dice; si ya tienes acceso, te lleva al paso. `EquipoRepository` (`core/services/equipo.repository.ts`) habla con las funciones de la base de datos. El enlace se monta con `environment.urlPublica` (si está vacía, con la dirección de la ventana: en el navegador sirve, en la app de Android hay que poner la dirección pública cuando la web esté publicada). **Un auxiliar** ve el paso con la etiqueta «Auxiliar · paso compartido», y en «Mis Pasos» con «Auxiliar» en vez de «Capataz»; no ve «Pasar a histórico», «Reabrir» ni «Copiar paso»; en «Editar paso» el nombre, la hermandad, la fecha y el color salen bloqueados (solo cambia las trabajaderas, y solo guarda esas columnas); las sugerencias de «Pasos que ya has tenido» usan solo sus pasos. **Costaleros:** «Añadir costalero» usa `anadir_costalero` (una sola operación, también para el dueño); un auxiliar busca con `buscar_personas` en su catálogo y en el del dueño; la lista de Costaleros y el asistente de duplicados solo trabajan con **tu propio catálogo** (`PersonasService.propias`; `Persona` tiene `owner_id`). **Limitación:** no hay actualización en vivo entre cuentas: lo que hace el otro se ve al recargar. Para probarlo con una segunda cuenta de Google, mientras el proyecto de Google esté en modo «Pruebas», esa cuenta tiene que estar en la lista de usuarios de prueba
- **Usuario en el menú:** el pie del menú lateral muestra la cuenta con la que se inició sesión (foto de Google o iniciales, nombre y correo) en lugar del «Mi Capataz» fijo. Sale de los datos de la sesión (`AuthService.usuario`, una señal), sin consultar la base de datos
- **Tabla interna `capataces`** (decidido en la sesión 13): lista de quienes han entrado en la app, con correo, nombre, foto y `ultimo_acceso`. **Nadie la ve desde la app** (RLS activada sin políticas y sin permisos para anon ni authenticated). Su `id` es el de Supabase Auth (`auth.users`). Un trigger (`alta_capataz`) crea la fila al registrarse alguien y la función `registrar_acceso()` (la llama `AuthService.registrarAcceso()` desde `authGuard` una vez cada vez que se abre la app) crea la fila si faltara y actualiza `ultimo_acceso`. `owner_id` de `personas`, `pasos` y `duplicados_descartados` pasa a ser clave foránea a `capataces` (con `on delete cascade`: si se borra un capataz, se borran sus datos). Está en `supabase/schema.sql` (para un proyecto nuevo) y en `supabase/migracion-01-capataces.sql` (para el proyecto que ya existe)

### 📍 Estado actual
> Compila y pasa el lint. **Sin probar contra Supabase** (el usuario hará las pruebas). **Todo se guarda de verdad en Supabase:** pasos, trabajaderas, eventos, personas, costaleros, relevos y asistencias.

### ⏭ Pendiente
- [ ] **Ejecutar `supabase/migracion-06-equipo-auxiliares.sql`** en Supabase (SQL Editor). No rompe la app actual; es la base del equipo de auxiliares
- [ ] **Ejecutar `supabase/migracion-05-relevos-restricciones-diferidas.sql`** en Supabase (SQL Editor). Sin ella, intercambiar a dos costaleros de puesto daría error de guardado
- [ ] **Ejecutar `supabase/migracion-04-costalero-unico-por-paso.sql`** en Supabase (SQL Editor). Hasta entonces la app ya avisa, pero la base de datos no lo impide
- [ ] **Ejecutar `supabase/migracion-03-notas-evento.sql`** en Supabase (SQL Editor). Sin ella no se pueden guardar eventos, porque la app ya envía el campo `notas`
- [ ] **Ejecutar `supabase/migracion-02-tipo-evento.sql`** en Supabase (SQL Editor). **Sin ella no se pueden crear ni editar eventos**, porque la app ya envía el campo `tipo`
- [ ] **Ejecutar `supabase/migracion-01-capataces.sql`** en Supabase (SQL Editor). Hasta entonces la app funciona, pero no se anota el último acceso y `owner_id` no tiene clave foránea
- [ ] Probar el flujo completo en `http://localhost:8100` (si Google está en modo «Pruebas», la cuenta debe estar en usuarios de prueba)
- [x] Botón «Cerrar sesión» en el menú lateral (pie del menú; en móvil, solo el icono en la barra superior). Pide confirmación, llama a `AuthService.signOut()` y lleva a `/login`. **Sin probar todavía**
- [ ] **Pantalla de permisos de Google (sesión 13):** al iniciar sesión, Google muestra el dominio `acuxcxgxbficqcbjgwyw.supabase.co` junto al título, y eso da poca confianza. Opciones: (a) rellenar la pantalla de consentimiento de Google (nombre de la app, logotipo, dominio, política de privacidad) y pedir la verificación de marca, gratis; (b) dominio propio en Supabase, de pago; (c) login con Google Identity Services y `signInWithIdToken`, gratis pero más trabajo. Elegida la (a); pasos guardados en `GOOGLE-LOGIN-MARCA.md`
- [ ] Login en el APK de Android: hace falta un deep link de Capacitor (esquema de URL propio) y añadirlo a las Redirect URLs de Supabase
- [ ] **Pantalla de perfil** (`/perfil`): el menú ya enlaza a ella pero no existe (ver «Pendiente / Futuro» en CONTEXT.md)
- [ ] **Instrucciones para «Añadir a pantalla de inicio»** en el móvil (iPhone y Android): ver «Pendiente / Futuro» en CONTEXT.md
- [ ] **Analítica web** (Cloudflare Web Analytics recomendado) y decisión sobre los anuncios (por ahora, sin anuncios): ver CONTEXT.md
- [ ] **Publicar la web** (ver `DESPLIEGUE.md`): Cloudflare Pages recomendado; después, alta de la dirección en Supabase y Google y `urlPublica` en `environment.prod.ts`
- [ ] Añadir el dominio de producción a Google (orígenes autorizados) y a Supabase (Site URL / Redirect URLs)
- [x] **Fase 2 de Supabase: ensayos** (hecha, pendiente de probar)
- [x] **Fase 3 de Supabase: personas y costaleros** (hecha, pendiente de probar)
- [x] Fase 4: asistencias (pase de lista) (hecha, pendiente de probar)
- [x] Fase 5: relevos y puestos (hecha, pendiente de probar)

---

## [0.12.0] - 2026-11-17 · Sesión 12: Ideas nuevas y calendario en los campos de fecha

### ✅ Hecho
- **Icono de calendario** en todos los campos de fecha (fecha de procesión, ensayos y filtros de la lista de ensayos). En el móvil el campo mostraba una flecha de desplegable. Ahora se ve un calendario dorado y al pulsar se abre el selector nativo de siempre. La regla está una sola vez en src/global.scss, y se han quitado las cuatro copias que había en las pantallas
- **Pantalla «Pasos históricos»** (menú «Históricos», ruta `/historico`): lista los pasos cuya fecha de procesión ya pasó, agrupados por año (el más reciente primero), con fecha, trabajaderas, costaleros y ensayos. Al pulsar uno se abre su ficha y la flecha «volver» (y el botón atrás del móvil) regresa a esta pantalla. Un paso es histórico si `fecha_procesion < hoy`; sin fecha sigue vigente
- **Los pasos históricos son de solo lectura:** en su ficha se ocultan Editar, Añadir costalero, Nuevo ensayo, editar ensayo e Invitar auxiliar, y los costaleros dejan de ser enlaces. Sale un aviso arriba. La pestaña Relevos se ve sin poder crear, sugerir, copiar, vaciar, cambiar el número, editar calles o marchas ni colocar gente (`soloLectura` en `TableroRelevosComponent`). **El pase de lista se puede ver** (botón «Ver lista» en cada ensayo): sale como «Lista de asistencia», con el estado de cada costalero y su nota, sin botones ni «Guardar». Una guardia de rutas (`pasoEditableGuard`, `core/guards/`) devuelve a la ficha si se intenta abrir a mano una pantalla de edición de un paso histórico (editar paso, añadir costalero, ficha del costalero, crear o editar ensayo)
- **Fecha de procesión por defecto:** si al crear o editar un paso no se pone fecha, se guarda el **siguiente 1 de junio posterior a hoy** (`fechaProcesionPorDefecto()` en `core/utils/fechas.ts`; hoy 15/12/2026 da 01/06/2027). Bajo el campo, un aviso (`AvisoFechaProcesionComponent`) explica qué fecha se pondrá, que al día siguiente el paso pasa a «Pasos históricos» y queda solo de lectura, y que se puede cambiar editando el paso antes. Si se elige una fecha ya pasada, avisa de que el paso nacerá como histórico
- **Copiar un paso** (`/pasos/:id/copiar`, botón «Copiar» en cada tarjeta de históricos y «Copiar paso» en su ficha): crea un paso nuevo con otro nombre y fecha de procesión (con el aviso de la fecha por defecto) y casillas para elegir qué se copia: **color, trabajaderas** (número, costaleros por trabajadera y diferencias de altura), **ensayos** (solo nombre y lugar; las fechas quedan vacías) y **cantidad de relevos** (vacíos; necesita las trabajaderas). Los costaleros y las asistencias nunca se copian. Lógica en `CopiarPasoService`
- **Sugerencias al crear un paso:** el campo Nombre muestra, al enfocarlo o al escribir, «Pasos que ya has tenido» (histórico, un solo nombre aunque se repita en varios años; sale el más reciente), a modo de desplegable. Al elegir uno se rellenan nombre y hermandad y se ofrece «Copiar datos» (lleva a la pantalla de copiar)
- **Pasar a histórico a mano:** botón «Pasar a histórico» en la ficha de un paso vigente, con confirmación. El paso queda de solo lectura y sale en Históricos (agrupado por el año en que se pasó a histórico, o el de su procesión si ya pasó). Mientras su fecha de procesión no haya pasado, la ficha tiene «Reabrir paso» (vuelve a Mis Pasos). Campos nuevos en `Paso`: `historico_manual` y `fecha_historico`
- **Supabase, fase 1 (preparada):** URL y clave publishable en `src/environments/environment.ts` y `environment.prod.ts`. Esquema completo en `supabase/schema.sql`: 9 tablas, auditoría `idate`/`iuser`/`udate`/`uuser` con trigger (`auth.uid()`), RLS por capataz (cada uno solo ve lo suyo; las filas hijas se comprueban contra su paso), sin acceso anónimo y función `public.ping()`. Tarea programada `.github/workflows/supabase-ping.yml` para que el proyecto no se pause. **Falta ejecutar el SQL** y crear los secrets en GitHub. La app sigue con datos de prueba: todavía no usa Supabase
- Se quita el campo `imagen_url` del paso (esquema, modelo y datos de prueba): no había forma de poner una imagen y siempre iba vacío
- **Límites de longitud de los textos** (base de datos y formularios con `maxlength`): nombre, apellidos y alias de persona 100; teléfono 30; nombre del paso 150; hermandad 250; descripción de ensayo, lugar y calles 150; cada marcha 150; motivo de cancelación del ensayo 100; notas y motivos (baja, asistencia, puesto de relevo) 2000. En el SQL son `check (char_length(...) <= N)` (y la función `marchas_cortas` para las marchas); si se cambia un límite hay que cambiarlo en los dos sitios. **Contador discreto** (`ContadorCaracteresDirective`, atributo `appContador`): solo aparece, pequeño y apagado («132 / 150»), cuando el texto llega al 80 % del límite, y cambia de color al llegar al máximo. Está en los campos de los formularios (nombres, alias, hermandad, ensayos, notas, motivos y pase de lista). No lo llevan el teléfono, las calles, las marchas ni las notas del selector de puestos, que son cortos o van en filas ajustadas
- Los pasos históricos **ya no salen** en Mis Pasos, Ensayos, estadísticas ni en la carga de relevos / insignia «varios pasos» (`getPasos()`, `getCostalerosVigentes()` y `getEnsayosVigentes()` en `MockDataService`)
- Datos de prueba: dos pasos históricos de 2025 (6. Cristo de las Aguas, 7. Virgen de la Esperanza, con el mismo nombre que el paso 2 para probar repetidos) con trabajaderas, costaleros y ensayos
- Decididas las ideas nuevas (ver "Pendiente / Futuro" en CONTEXT.md): campos de auditoría, fecha de procesión por defecto, pasos históricos con copia, sugerencia de pasos al crear, ping automático a Supabase y publicar solo como web

### 📍 Estado actual
> Compila y pasa el lint. Falta ver el icono y la pantalla de históricos en el móvil. Falta probar en el móvil el copiado, las sugerencias y el histórico manual. Las ideas nuevas están anotadas y sin implementar, salvo el icono del calendario.

### ⏭ Pendiente
- [ ] Copiar un paso desde históricos (color, trabajaderas, ensayos sin fecha y número de relevos; sin costaleros) y sugerencias al crear un paso
- [ ] Campos de auditoría (`idate`, `iuser`, `udate`, `uuser`) en el esquema de Supabase (fase 1)

---
## [0.11.0] - 2026-11-16 – Sesión 11: Duplicados de dos en dos

### Hecho
- **Duplicados:** los grupos de 3 o más fichas con el mismo nombre se revisan de dos en dos. El asistente pregunta por una pareja; si son la misma, se elige la correcta y se fusiona (el grupo se vuelve a evaluar con el resto); si no, solo se descarta esa pareja (PersonasService.descartarPareja). getDuplicados devuelve solo las fichas que siguen en duda y getParejaPendiente la siguiente pareja.
- Tercera ficha de prueba de Antonio García Pérez (esperanza, te3) para probar un grupo de 3.
- Pendiente: las parejas descartadas siguen en memoria (pasar a Supabase). Probar el grupo de 3 en el navegador/móvil.

---

## [0.10.0] - 2026-11-15 · Sesión 10: Relevos más justos, marcas sutiles y pasos externos

### ✅ Hecho
- **Sugerencia de relevos rehecha.** Ya no rellena relevo a relevo: planifica cada trabajadera entera (todos sus relevos a la vez) y respeta lo que el capataz ya había colocado. Reglas nuevas (ver `CONTEXT.md`, "Sugerir relevo"):
  - Cupo de relevos: todos hacen los mismos o uno más. El relevo de más va a quien mejor asistencia tiene; si empatan, a quien más descansado pueda venir
  - Asistencia para repartir: presente 1, **ausencia justificada 0,5**, sin justificar 0. La justificada resta menos que la injustificada, pero algo más que no faltar (se mantiene el criterio de siempre)
  - Excepción: con una asistencia muy distinta (media diferencia o más, con 3 ensayos marcados como mínimo) el de peor asistencia hace un relevo menos. Nunca más de 2 de diferencia
  - Descanso: se evita hacer 3 relevos seguidos y, en menor medida, 2
  - La Entrada (y algo menos la Salida) van a quienes mejor asistencia tienen. Se mantiene "quien no hace la Salida hace la Entrada"
- **Pasos externos**: nuevo campo "Otros pasos que saca (fuera de tu cuadrilla)" en la ficha de la persona (editar y detalle). Cuenta como carga en el desempate de descanso
- **Marcas sutiles** en las casillas de relevos (pestaña Relevos y selector): punto lleno = saca más pasos (otro paso tuyo o externo), anillo vacío = aspirante. Leyenda bajo la cuadrícula que explica también el "2/3". El aviso emergente de la casilla lo describe con palabras
- Icono ampliado y centrado (ver 0.9.0): pasa del 63 % al 82 % del ancho
- **Leyenda arriba**, antes de la cuadrícula, con cada explicación en su propia línea
- Tras sugerir ya no sale "Sugerencia lista: N puestos rellenados". Solo se avisa si hay algo que decir (puestos vacíos o trabajaderas sin descanso posible)
- **Marchas por relevo** (pestaña Relevos): botón con nota musical en cada tarjeta que despliega o pliega la lista (oculta por defecto). Se pueden añadir, subir, bajar y quitar; un contador en el botón indica cuántas hay
- **Asistencia con el mismo total para todos**: el número pequeño de cada casilla ya no es "asistidos / marcados" sino "asistidos / ensayos celebrados del paso" (con 3 ensayos, quien fue a 1 ve "1/3"). Si a alguien le falta indicar si asistió a algún ensayo, sale un **"!"** de aviso en su casilla (y una línea en la leyenda); el aviso emergente dice a cuántos ensayos. Los sin marcar no cuentan para repartir relevos
- **Una sola pestaña de relevos**: se queda la nueva (renombrada a "Relevos") y se borran la original, su editor por relevo (`/pasos/:pasoId/relevos/:id`), las miniaturas con iniciales y el código que quedó sin uso

### 🐛 Bugs corregidos
- Botón atrás del móvil: estando en "Mis Pasos" ahora pregunta si se quiere salir de la app. Antes seguía volviendo por el historial del móvil y no preguntaba nunca
- **Flecha "volver" fija** arriba mientras se hace scroll (`VolverFijoComponent`), en todas las pantallas que tenían flecha (detalle y edición de paso, nuevo paso, ficha, edición y alta de costalero, ensayos y pase de lista). Sustituye al enlace "volver" antiguo. En el móvil, la zona con scroll empieza justo debajo de la barra del menú (margen en vez de relleno)
- **Build de producción arreglado**: el presupuesto de estilos por componente (`anyComponentStyle` en `angular.json`) pasa de 2/4 kB a 9/12 kB; 
px ng build compila sin errores ni avisos
- Pase de lista: los costaleros salen ordenados por trabajadera y, dentro de cada una, por orden alfabético (antes por calzo)
- Botón atrás del móvil: ahora va a la **pantalla padre** (la misma a la que lleva la flecha 'volver' de cada pantalla) en vez de recorrer todo el historial. De editar un costalero vuelve al listado, y del listado a Mis Pasos. En el paso 2 de 'Nuevo paso' vuelve al paso 1
- El menú marca la sección activa al navegar con el botón atrás, y el aviso de salida se dibuja al momento. La app no usa zone.js, así que esos cambios no se repintaban hasta el siguiente toque (ahora son señales)

### 📍 Estado actual
> Comprobado con los datos del Cristo del Perdón (Rivas y Quintero con 3 relevos, Salcedo y Tapia con 2; Valdés y Escudero en la Entrada), el Gran Poder (20 relevos, 15 cada uno) y la Virgen de la Alegría (2 relevos cada uno). Compila y pasa el lint. **Falta probarlo en el móvil** y regenerar el APK.

### ⏭️ Pendiente
- [ ] Sacar a un archivo común los estilos repetidos de las pantallas (sin código duplicado) y volver a bajar el límite de estilos
- [ ] Que el capataz confirme los relevos del Cristo del Perdón con la versión nueva (pregunta 12)
- [ ] Preguntar los pasos externos también al crear un costalero nuevo (hoy solo se edita en su ficha)

---

<!-- PLANTILLA para próximas sesiones:

## [0.x.0] — YYYY-MM-DD · Sesión N: Título

### ✅ Hecho
- 

### 🐛 Bugs corregidos
- 

### 📍 Estado actual
> 

### ⏭️ Próxima sesión
- [ ] 

-->
