# Mi Cuadrilla — Contexto del Proyecto

## 🎯 Descripción general

**Mi Cuadrilla** es una aplicación móvil (PWA primero, luego Android) pensada para capataces y auxiliares de pasos de Semana Santa. Su objetivo es digitalizar y facilitar la gestión de la cuadrilla de costaleros: igualá, control de asistencia a ensayos y colocación en el paso.

El problema que resuelve: sustituir el uso de Excel en móvil (muy incómodo) por una app diseñada específicamente para este dominio.

> **Estado actual (sesión 13):** hay login con Google y **todos los datos se guardan en Supabase** (pasos, trabajaderas, eventos, personas, costaleros, relevos y asistencias). Ya no queda nada solo en memoria. Cada cuenta empieza vacía. Sin anuncios por ahora; la analítica está pendiente.

### 🤝 Cómo trabajamos
- **Siempre se actualizan `CONTEXT.md` y `CHANGELOG.md`** al terminar un cambio. Si queda una duda, se deja escrita en "Preguntas pendientes de responder" y se tacha cuando se decide.
- Los textos de la app y los documentos van en **español**. Los avisos solo aparecen cuando hay algo que avisar.
- Comprobación de cada cambio: `npx ng build --configuration development` y `npx ng lint`. `ng test` no arranca en este entorno (ver pendientes), así que la lógica se comprueba con scripts temporales fuera del proyecto, que se borran al terminar.
- Servidor de desarrollo: `npm start` (http://localhost:4200). Para probar en el móvil se genera el APK (ver "Probar en el móvil").

### 📌 Dónde lo dejamos (para retomar)
0. **Sesión 13 (v0.13.0): login con Google y fase 1 de Supabase (pasos y trabajaderas), pendiente de probar. Falta ejecutar `supabase/migracion-01-capataces.sql` (tabla interna de capataces y último acceso) `supabase/migracion-02-tipo-evento.sql` (tipo de evento) y `supabase/migracion-03-notas-evento.sql` (notas del evento).** La pestaña «Ensayos» ahora es **«Eventos»**: cada uno es de tipo «Ensayo» (se pasa lista y cuenta) u «Otros» (igualá, convivencia, retranqueo...: solo la fecha, sin lista ni estadísticas); ver CHANGELOG 0.13.0. Las cinco fases (pasos, eventos, costaleros, relevos y asistencias) están hechas; falta probarlas en conjunto. Los datos viven en MockDataService (caché en memoria) y PasosRepository los lee y escribe en Supabase; ver CHANGELOG 0.13.0. Google Cloud y Supabase ya están configurados (ver CHANGELOG 0.13.0). Archivos: `core/services/auth.service.ts`, `core/guards/auth.guard.ts` y `features/auth/pages/login`. Falta: probarlo en `http://localhost:8100`, botón «Cerrar sesión» y deep link para el APK.
1. **Siguiente tarea acordada: Supabase (en marcha, sesión 12).** El proyecto existe y responde, la URL y la clave pública ya están en `environment.ts` y el esquema está escrito en `supabase/schema.sql` (ejecutado en sesión 12; siguiente: login con Google). Antes: Todavía no hay proyecto creado; los pasos y las fases están en SUPABASE-SETUP.md. Los duplicados de 3 o más fichas ya funcionan de dos en dos (probado, sesión 11).
2. **Relevos:** **decidido (sesión 10): se queda la pestaña nueva** (ahora se llama "Relevos"). La pestaña original y su editor por relevo se han borrado, junto con las miniaturas con iniciales. Pendiente su respuesta sobre el paso "Cristo del Perdón" (pregunta 12).
3. Preguntas 1 a 8 sin responder; mientras tanto vale el comportamiento descrito en cada una.
4. Sin hacer todavía: Supabase, login y Equipo (auxiliares). El build de producción ya compila (sesión 10, con el límite de estilos subido); queda por limpiar el código repetido de estilos (ver "Pendiente / Futuro").
5. **Sesión 9 (v0.9.0):** menú sin "Trabajaderas" ni subtítulo "Semana Santa", flechas en las pestañas del detalle del paso (la derecha se ve desde el primer momento, se recalcula con `ResizeObserver`), versión visible en el menú (sale de `package.json`) e icono del llamador del Gran Poder. El capataz probó el APK: el icono se veía bien pero pequeño, así que se ha **ampliado y centrado** (ver CHANGELOG); **falta regenerar el APK y probarlo**. Las flechas siguen pendientes de confirmar.
6. **Pendiente de la sesión 9:** guardar la vista "en fila" de los relevos de cada paso (cuando haya base de datos).
7. **Sesión 10 (v0.10.0):** sugerencia de relevos rehecha (cupo por asistencia, descanso, Entrada para quien más asiste), puntos de "varios pasos" y "aspirante" con leyenda, y campo "otros pasos que saca" en la ficha de la persona. **Pendiente de probar en el móvil** (APK regenerado tras los cambios de la sesión 10, incluida la leyenda arriba y las marchas). El capataz dio por buenos los datos de prueba del Gran Poder (pregunta 6) y el icono se ve bien pero pequeño (ya ampliado, falta verlo en el APK). Las dos pestañas de relevos se han unificado en una (pregunta 16).

### 🚀 Publicación y cuentas (decisiones y dudas, sin cerrar)
- **Cuenta de desarrollador:** se usará el Gmail `enriqueprogrammer` (sirve para varias apps futuras, no solo cofrades). El canal de YouTube "Madrid entre costales" no se usa para publicar; se puede enlazar desde la ficha. Falta decidir el **nombre público** del desarrollador.
- **Google Play:** cuota única de 25 $, sin vía gratuita. Se deja para más adelante. Comprobar antes las condiciones vigentes para cuentas personales (fase de pruebas con testers, datos de contacto públicos). El id `com.micuadrilla.app` no se puede cambiar una vez subido.
- **App Store:** unos 99 $ al año, sin vía gratuita. Como particular se muestra el nombre legal; una marca exige cuenta de organización. Hace falta Mac o un servicio de compilación en la nube. Apple suele pedir también "Iniciar sesión con Apple" si hay login con Google. No existe carpeta `ios/` todavía.
- **Mientras tanto:** pruebas con el **APK** y con una **PWA** gratuita (hosting gratis; en iPhone se instala desde Safari con "Añadir a pantalla de inicio"). La PWA hay que probarla en un iPhone real.

### 🎨 Icono de la app
- Elegido: **llamador del Gran Poder** (balaustres, volutas, escudo con corona y angelitos), dorado sobre fondo `#12121f`. Fuentes SVG en `resources/` (`icon-only`, `icon-foreground`, `icon-background`); otras variantes y la foto de referencia en `resources/variantes/`. Alternativa por si se ve muy cargado en el móvil: `resources/variantes/2-simplificado/`.
- Regenerar: `npx @capacitor/assets generate --android --pwa --iconBackgroundColor "#12121f"` (después, revertir el reformateo que hace en `AndroidManifest.xml`). Favicon: `src/assets/icon/favicon.svg` (copia de `icon-only.svg`).
- Manifiesto web: `src/manifest.webmanifest` (copiado al build desde `angular.json`).

### 🔢 Versión
- La versión sale de `package.json` y se muestra en el menú lateral (`v0.12.0`; en móvil el pie del menú está oculto). Se sube al terminar cada sesión y se anota en `CHANGELOG.md`.

### Datos de prueba actuales (se quitarán al conectar Supabase)
| Paso | Trabajaderas | Relevos de prueba |
|------|--------------|-------------------|
| 1. Cristo de la Buena Muerte | 10 de 6 | **Ninguno** (a propósito, para ver la pantalla "¿cuántos relevos?") |
| 2. Virgen de la Esperanza | 7 de 5 | 20 relevos, **todos vacíos** |
| 3. Gran Poder | 7 de 6 | 20 relevos; solo **Salida, Relevo 1 y Entrada** tienen gente (30 de 42 puestos). Trabajaderas 1-5 con 8 costaleros para 6 puestos (rotan: los 10 que no salen entran en el Relevo 1 y en la Entrada). Los 8 costaleros de las trabajaderas 6 y 7 **quedan fuera** de todos los relevos |
| 4. Cristo del Perdón | 4 de 3 (4×3) | 18 costaleros (5+5+4+4): 12 salen, los 6 que quedan fuera entran en el Relevo 1 y también hacen la Entrada. 4 relevos. Tiene **3 ensayos pasados con asistencia** (fechas relativas a hoy, listas completas) para ver cómo influye la asistencia |
| 5. Virgen de la Alegría | 4 de 3 (4×3) | 24 costaleros = dos cuadrillas completas (6 por trabajadera). 4 relevos: cuadrilla A, B, A, B, **cada costalero siempre en el mismo puesto** |

- Los pasos 4 y 5 y los costaleros extra del Gran Poder son inventados (generados en `datos-prueba-relevos.ts`); los relevos de los pasos 4 y 5 salen de aplicar "Sugerir relevo".
- **Ensayos y listas pasadas en todos los pasos** (fechas relativas a hoy, siempre pasadas): Cristo (e12 completa y e13 sin lista), Esperanza (una completa y otra al 60 %), Gran Poder (una completa, una al 70 % y e15 casi vacía), Cristo del Perdón (tres completas) y Virgen de la Alegría (una completa y otra al 50 %). Sirven para probar la pantalla de Ensayos ("Lista incompleta" / "Sin pasar lista"), el pase de lista y la influencia de la asistencia en los relevos.
- Cristo, Esperanza y Gran Poder tienen pocos costaleros comparados con sus puestos (Cristo: 13 activos para 60 puestos), así que en ellos la sugerencia deja muchos puestos vacíos.
- En el listado de costaleros hay dos parejas de **duplicados de prueba** (Antonio García Pérez y Andrés Medina Ríos) para probar la fusión.

---

## 🏗️ Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Framework | Angular 22 + Ionic 9 |
| Mobile runtime | Capacitor 8 |
| Base de datos | Supabase (PostgreSQL) — pendiente |
| Autenticación | Supabase Auth (OAuth con Google, flujo PKCE) — implementado en sesión 13, pendiente de probar |
| Publicidad | **Sin anuncios por ahora** (decisión de la sesión 13, a valorar): AdMob solo existe en apps de Android/iOS, que están descartadas por el coste; en la web sería AdSense, que encaja mal con una app con login |
| Analítica | **Pendiente, se quiere poner.** Recomendado: Cloudflare Web Analytics (gratis, sin cookies, no pide aviso de cookies) + consultas a la base de datos para el uso real (capataces.ultimo_acceso, pasos, costaleros). Google Analytics 4 solo si hacen falta eventos o embudos (pide aviso de cookies). Ver «Pendiente / Futuro» |
| Plataforma objetivo | **PWA (web instalable desde el navegador).** Android (Google Play) y iOS (App Store) descartados por el coste; Capacitor y `android/` se conservan sin usar |
| Lenguaje | TypeScript |

---

## 🎨 Diseño

- Tema único: **Cofrade Clásico** (fondo oscuro, dorado como acento, solemne). Variables CSS en `src/global.scss` (`--mc-*`).
- **Sidebar lateral** colapsable al estilo GitHub (ancho con iconos y texto / estrecho solo con iconos). En móvil pasa a barra superior.
- **Color por paso**: el capataz elige el color de cada paso y tiñe sus tarjetas, números de trabajadera, etc.
- Los costaleros dados de baja se muestran **apagados** (sin colores de alarma) con una etiqueta "Baja" legible. Lo mismo con los ensayos cancelados.
- Los **avisos solo aparecen cuando hay algo que avisar** (duplicados, ensayos sin lista, costaleros sin marcar...). Nada de etiquetas tipo "todo correcto".

---

## 👥 Roles de usuario

| Rol | Descripción |
|-----|-------------|
| `owner` (Capataz) | Crea y gestiona el paso. Puede invitar auxiliares. Control total. |
| `auxiliar` | Ayudante del capataz. Permisos por definir (posible sistema de permisos). |

> Los **costaleros NO tienen acceso a la app**. Son datos gestionados por capataz/auxiliares.

### Varias cuentas y visibilidad de costaleros (propuesta, pendiente de decidir)

Cuando haya Supabase habrá **varias cuentas de capataz independientes**, cada una con sus pasos. Propuesta:

- **El "catálogo global" de personas es global dentro de una cuenta**, no entre cuentas. Cada capataz ve y edita solo su propio catálogo (`persona.owner_id`). Un capataz **no** puede ver la lista de costaleros de otro capataz ajeno: son datos personales (nombre, apellidos, teléfono) que recogió otra persona/hermandad, y compartirlos sin permiso es un riesgo de privacidad (RGPD/LOPDGDD). La detección de duplicados y la fusión trabajan solo dentro del catálogo propio.
- **Un auxiliar** de un paso ve los costaleros de **ese paso** (por ser miembro del paso), pero solo en el contexto de ese paso. No se mezclan con su propio catálogo.
- **Auxiliar en un paso y capataz en otro** (decisión): los catálogos no se mezclan automáticamente. Al **añadir un costalero** en su propio paso, el auxiliar va **escribiendo el nombre** y, si ese costalero aparece en un paso donde él es auxiliar, la sugerencia lo muestra indicando **en qué paso está** y ofrece **"Añadir a mi nómina"**. Eso **copia** nombre, apellidos y teléfono a su catálogo (copia independiente: los cambios posteriores no se sincronizan). Si el teléfono ya existe en su catálogo, se vincula en vez de duplicar. El capataz dueño del paso original **no puede prohibirlo**: no son datos sensibles y el auxiliar ya los ve en su paso.
- En Supabase: RLS por `owner_id` y por pertenencia a `paso_miembros`. Ver preguntas pendientes 9 a 11.

---

## 📦 Entidades del dominio

### Persona (catálogo global **de la cuenta del capataz**)
Identidad real de un costalero, **independiente de los pasos de ese capataz**. Los datos personales se editan una sola vez (desde el listado global de costaleros) y se ven en todos sus pasos. No se comparte entre cuentas de capataz distintas (ver "Roles de usuario").

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Inmutable, generado al crear la persona (no basado en el nombre) |
| nombre | string | |
| apellidos | string | |
| telefono | string | **Identificador humano** de la persona. Se puede modificar si cambia de número. No se pide DNI (invasivo) |
| alias | string? | Apodo, solo informativo (no es un identificador) |
| pasos_externos | number? | **Otros pasos que saca fuera de tu cuadrilla** (donde no eres capataz). No aparecen en tu lista de pasos, pero son carga: cuentan en el desempate de descanso al sugerir relevos y activan el punto de "varios pasos". Se edita en la ficha de la persona |

### Paso
El proyecto principal. Un capataz puede tener varios pasos.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| nombre | string | Nombre del paso (único campo obligatorio al crearlo) |
| descripcion | string? | Hermandad (ej: "Hermandad de los Estudiantes") |
| owner_id | UUID | Capataz propietario |
| num_trabajaderas | number | Número de trabajaderas |
| capacidad_trabajadera | number | Costaleros que caben en cada trabajadera (**igual en todas**, dato global del paso) |
| color | string? | Color elegido por el capataz (hex) |
| fecha_procesion | date? | Fecha de la procesión (opcional) |

### Trabajadera
Tiene una **identidad** (id) y una **posición** (`numero`). Sus costaleros y su diferencia de altura van ligados al id; el número que se muestra es solo la posición.
Reordenar trabajaderas = cambiar `numero`; los costaleros y las medidas se quedan con su trabajadera.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identidad de la trabajadera |
| paso_id | UUID | Paso al que pertenece |
| numero | number | **Posición** en el paso (1, 2, 3...). Cambia al reordenar |
| diferencia_altura_cm | number | Diferencia respecto a la trabajadera de referencia (la más alta = 0). **La app no la calcula**: se mide en la igualá y se introduce a mano |

### Costalero (registro de una persona en un paso)
Una misma persona puede estar en varios pasos, en trabajaderas distintas y con calzo distinto.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Registro de esta persona en este paso |
| persona_id | UUID | Persona real (fuente de verdad de nombre, apellidos, teléfono, alias) |
| paso_id | UUID | Paso |
| trabajadera_id | UUID | Trabajadera asignada en este paso |
| calzo_cm | number | Suplemento en cm (admite decimales: 0.5, 1.5...) respecto al más alto de su trabajadera. 0 = el más alto |
| es_aspirante | boolean | Etiqueta "Aspirante". Cuenta igual que un costalero normal |
| activo | boolean | `false` = dado de baja o aspirante descartado **en este paso** |
| posicion | number? | Posición dentro de la trabajadera (mapa visual, futuro) |
| notas | string? | Libre. Se usa también como **motivo de la baja** |

Reglas:
- Los **inactivos** se ven apagados en el detalle del paso (al final de su trabajadera) pero **no cuentan** en totales, contadores ni pase de lista.
- En el listado global, una persona solo muestra los pasos en los que está **activa**. Si solo estaba en un paso y se dio de baja, aparece "Sin pasos asignados".
- Al **quitar la baja** se borra el motivo (notas).
- Dentro de una trabajadera se ordenan por `calzo_cm` ascendente y, si empatan, por apellidos.
- Nombre, apellidos y teléfono se leen siempre de la **Persona**, no del registro.

### Ensayo
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| paso_id | UUID | Paso |
| fecha | date | Fecha del ensayo (**obligatoria**) |
| descripcion | string | Nombre libre: "Ensayo 1", "Mudá", "Retranqueo"... |
| lugar | string? | Lugar (la mudá o el retranqueo pueden ser en sitios distintos) |
| cancelado | boolean? | Ensayo cancelado (lluvia, etc.): no cuenta como próximo ni se pasa lista |
| motivo_cancelacion | string? | Se borra al quitar la cancelación |

El **próximo ensayo** es el de fecha más cercana a hoy (o posterior), con fecha puesta y no cancelado. Cambia solo al pasar el día.

### Asistencia
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| ensayo_id | UUID | Ensayo |
| costalero_id | UUID | Registro de costalero |
| estado | enum | `presente` / `ausente` / `justificada`. Si no hay registro, el costalero está **sin marcar** |
| notas | string? | Motivo de la ausencia o justificación (solo para ausente y justificada) |

### Relevo
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| paso_id | UUID | Paso |
| orden | number | 1 = Salida ... N = Entrada. El nombre no se guarda, se deduce del orden |
| calle_inicio | string? | Calle donde empieza el relevo |
| calle_fin | string? | Calle donde termina el relevo |

### Asignación de relevo (puesto ocupado)
Si no hay registro, el puesto está vacío.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| relevo_id | UUID | Relevo |
| trabajadera_id | UUID | Trabajadera (fila) donde va en ESTE relevo, que puede no ser la suya |
| columna | number | Puesto dentro de la trabajadera (0, 1, 2...) |
| costalero_id | UUID | Costalero. **Único dentro de un relevo**, pero puede estar en N relevos |
| nota | string? | Ej: "va con calzo de 2 cm" |

---

## 🔍 Identificación de personas y duplicados

- Al añadir un costalero se **autocompleta** por nombre/apellidos con las personas ya en nómina. Al elegir una sugerencia se rellenan nombre, apellidos, teléfono y alias; el calzo y si es aspirante se ponen a mano.
- Si se escribe a mano y el **teléfono ya existe** en otra persona → aviso "¿es la misma persona?".
- Si el **nombre es similar** pero el teléfono distinto → aviso de posible duplicado.
- El listado global marca los posibles duplicados (mismo nombre, distinto teléfono) con un icono de alerta y un filtro para revisarlos.
- Los grupos de 3 o más fichas se revisan de dos en dos: cada decisión es una pareja (fusionar o descartar). Pendiente: guardar las parejas descartadas en Supabase.

---

## 🗺️ Flujo principal de uso

1. **Crear paso** (wizard de 2 pasos): datos del paso (solo el nombre es obligatorio) y después, opcionalmente, los ensayos.
2. **Igualá**: el capataz apunta cada costalero (nombre, apellidos, teléfono, calzo, si es aspirante, trabajadera) y la diferencia de altura de cada trabajadera.
3. **Editar paso**: nombre, hermandad, color, fecha de procesión, costaleros por trabajadera, nº de trabajaderas, diferencia de altura y **orden** de las trabajaderas (flechas subir/bajar).
   - Al **quitar** una trabajadera que tiene costaleros, la app avisa y deja elegir a qué otra trabajadera se mueven.
4. **Ensayos**: crear, editar, borrar y marcar como cancelado. Hay una **pantalla general de Ensayos** (menú lateral) con los de todos los pasos: por defecto los futuros (hoy incluido, del más cercano al más lejano); filtros Futuros / Pasados / Todos, por paso y por rango de fechas; también se pueden crear desde ahí eligiendo el paso. Los cancelados salen apagados y los pasados con la lista **pendiente** se marcan: "Sin pasar lista" si no hay nadie marcado y "Lista incompleta" si faltan costaleros activos por marcar (una lista a medias cuenta como pendiente). Arriba hay un aviso, que solo aparece si hay alguno, que filtra esos ensayos.
5. **Pase de lista**: los costaleros salen **ordenados por trabajadera y, dentro de cada una, por orden alfabético** (nombre y después apellidos, porque el nombre es lo primero que se lee); todos parten **sin marcar**; se marca presente / justificada / ausente (pulsar de nuevo el botón activo lo desmarca), con nota para ausentes y justificados. Se puede guardar con costaleros sin marcar (avisa de cuántos quedan) y retomarlo después. Los sin marcar no cuentan como nada.
6. **Equipo**: pendiente (ver más abajo).
7. **Relevos** (pestaña del paso): al entrar por primera vez se pregunta cuántos relevos se harán (de **2 a 20**; se puede escribir el número o usar los botones − / +). El primero se llama **Salida**, el último **Entrada** y los de en medio **Relevo 1, 2...**. Se puede cambiar el número en cualquier momento con "Cambiar nº de relevos":
   - **Al reducir** se avisa de que se quitan relevos **de en medio** (los más cercanos a la Entrada; la Salida y la Entrada se mantienen) y de cuántos puestos ya colocados se pierden.
   - **Al aumentar** se avisa de que los nuevos se añaden **al final, justo antes de la Entrada** (la Entrada sigue siendo el último). Ver pregunta pendiente 1.

   La pestaña **Relevos** muestra una tarjeta por relevo con su cuadrícula completa (ver "Pestaña Relevos" más abajo). Reglas al colocar:
   - Se toca un puesto y se elige al costalero (primero salen los de esa trabajadera; con un botón se ven los de otras). Un costalero **no puede estar dos veces en el mismo relevo**; si ya está en otro puesto, elegirlo lo **cambia de sitio** (intercambia con quien hubiera).
   - Cada relevo guarda la **calle donde empieza**, la **calle donde termina** y sus **marchas**.
   - Si se pone a alguien en una **trabajadera que no es la suya** se avisa y se puede dejar una **nota** (ej: "va con calzo de 2 cm"). El puesto queda marcado con la T de su trabajadera de origen.
   - El capataz coloca libremente (no hay orden obligatorio por calzo). Los costaleros de baja no se ofrecen.
   - **Copiar el relevo anterior**, **Vaciar** y **Sugerir** (un relevo, o "Sugerir los que faltan" para todos).
   - **Sugerir relevo** (sin IA, reglas fijas): rellena solo los puestos vacíos y no toca lo que el capataz ya haya colocado. **Se planifica cada trabajadera entera** (todos sus relevos a la vez, sin tocar lo ya colocado), buscando el reparto de menor "coste" entre sus **propios costaleros activos**, y de ese plan se coloca el relevo pedido (o todos, con "Sugerir los que faltan"). Reglas, de más a menos peso:
     1. **Cupo de relevos**: con N costaleros y R relevos, cada uno hace los mismos o uno más. Los relevos de más van a quien **mejor mérito de asistencia** tiene (**presente = 1, ausencia justificada = 0,5, ausencia sin justificar = 0**; sin datos = 0,5). Si hay empate, a quien **más descansado pueda venir**: el que menos pasos saca en total (los suyos en tus pasos **más los "otros pasos" fuera de tu cuadrilla** que apunta el capataz en su ficha). **Excepción:** si dos costaleros tienen una asistencia muy distinta (**media diferencia o más**, con al menos 3 ensayos marcados cada uno), el de peor asistencia hace un relevo menos y se lo queda el de mejor. Nunca pasa de **2 relevos de diferencia** entre el que más y el que menos.
     2. **Descanso**: se evita que alguien haga **3 relevos seguidos** y, en menor medida, 2 seguidos (si la trabajadera no puede rotar, como 4 costaleros para 3 puestos, es inevitable y no se avisa).
     3. **Salida / Entrada**: quien no hace la Salida **tiene que hacer la Entrada** (y al revés), siempre que haya hueco para todos.
     4. **La Entrada y, algo menos, la Salida** van a quienes mejor mérito de asistencia tienen: quien ha ido a todos los ensayos hace la Entrada antes que quien tiene una falta sin justificar.
     5. **Trabajadera doblada** (el doble de costaleros que puestos, p. ej. 6 para 3): sale el cambio completo de forma natural por la regla de descanso.
     6. **Al azar** entre repartos igual de buenos, para no favorecer siempre a los mismos. Por eso el resultado puede cambiar al repetir la sugerencia. **El calzo y el orden alfabético no cuentan.**

     Ejemplo real (Cristo del Perdón, trabajadera 2: Rivas con una justificada y Salcedo con una sin justificar): Rivas y Quintero hacen 3 relevos, Salcedo y Tapia 2. En la trabajadera 3, Valdés (3 ensayos) hace la Entrada, y en la 4, Escudero.

     Nunca mueve a nadie a otra trabajadera: si faltan costaleros, el puesto queda vacío y se avisa. Si una trabajadera tiene **tantos costaleros como puestos (o menos)** también se avisa, porque son los mismos en todos los relevos y no hay a quién dar descanso. En la pestaña hay también "Sugerir los que faltan" para todos los relevos a la vez.

   **Posición:** cada costalero **mantiene su puesto durante toda la procesión**. Al sugerir un relevo, cada uno vuelve al puesto que ya ocupó en esa trabajadera (el del relevo más cercano) si está libre; quien entra releva a quien sale en su mismo puesto. Con "Sugerir los que faltan" (todos los relevos a la vez) se hace además un ajuste final por trabajadera para que **el mayor número posible** de costaleros quede en el mismo puesto en todos sus relevos. Con dos cuadrillas completas (como la Virgen de la Alegría) es siempre el 100 %. Si una trabajadera rota con menos costaleros de los que harían falta como puestos fijos (por ejemplo 4 para 3 puestos), algún costalero tiene que moverse al hueco del que sale. Si el capataz ya había colocado a alguien en una trabajadera, el ajuste no la toca.

   **Cuadrícula:** casillas **rectangulares y compactas**, para que una cuadrícula pequeña (p. ej. 4×3) no se estire en pantallas grandes.
   - **Casillas**: cada puesto ocupado muestra el **nombre completo** (primer apellido arriba, nombre debajo; se recorta con "…" si no cabe y el nombre entero sale al tocar o al pasar el ratón). En la esquina inferior derecha de cada casilla hay, muy discreto, un número pequeño con la **asistencia a ensayos**: "asistidos / ensayos celebrados del paso" (**el total es el mismo para todos**: con 3 ensayos celebrados, quien fue a 1 ve "1/3"; no se cuentan los futuros ni los cancelados). El detalle (asistidos, justificadas, ausencias, sin marcar) sale en el aviso emergente de la casilla. En el selector de costalero también aparece a la derecha de cada nombre. El selector no indica en qué otro puesto está colocado cada uno.
   - **Marcas sutiles** (esquina inferior izquierda de cada casilla de la pestaña Relevos y a la derecha del nombre en el selector): un **punto lleno dorado** = saca más pasos (está activo en otro paso tuyo o tiene "otros pasos" fuera de tu cuadrilla en su ficha); un **anillo vacío** = aspirante; un **"!" de color de aviso** = **falta indicar si asistió a algún ensayo** (en el aviso emergente dice a cuántos). Los ensayos sin marcar no cuentan como nada para repartir relevos. **Encima** de la cuadrícula (para saber qué significa cada cosa antes de empezar), una **leyenda** (`LeyendaRelevosComponent`) con cada explicación en su propia línea, una debajo de otra, que explica el "2/3" y los puntos, y solo menciona lo que se ve en pantalla. El aviso emergente de la casilla también lo dice con palabras. Componentes: `MarcasCostaleroComponent` y `LeyendaRelevosComponent` en `features/relevos/components/marcas-costalero/`.

   **Pestaña Relevos** (`TableroRelevosComponent`): muestra **todos los relevos a la vez**, cada uno en una tarjeta con su cuadrícula completa y con **nombres completos** (sin iniciales; primer apellido arriba, nombre debajo, asistencia en la esquina). Dos formas de verlos, con un conmutador: **Cuadrícula** (las tarjetas se reparten por la pantalla y bajan de línea; una por línea en el móvil) y **Fila** (una sola fila que se desliza a los lados, para ver el relevo vecino mientras se coloca). Cada tarjeta lleva sus acciones como iconos: **sugerir** este relevo (✨), **copiar el anterior**, **vaciar** (ambos piden confirmación si hay gente colocada) y **calles** (📍, se editan en la propia tarjeta). Arriba: "Sugerir los que faltan" y "Cambiar nº de relevos" (con los mismos avisos). Al tocar un puesto se abre la ventana de selección de costalero (`SelectorCostaleroComponent`): buscador, primero los costaleros de esa trabajadera, otras trabajaderas bajo petición (con aviso y nota opcional) y asistencia a la derecha de cada nombre. **Quien ya está en el puesto sale el primero de la lista con el mismo tamaño y datos que los demás**, más suave y con una línea de color en el borde izquierdo; al tocarlo se edita su nota o se deja el puesto vacío. No hace falta entrar a cada relevo.
8. **Marchas del relevo** (hecho en la pestaña Relevos): cada tarjeta tiene un botón con nota musical (con un contador si ya hay marchas). **La lista está oculta por defecto** y se despliega o se pliega al pulsarlo; así caben 3 o 10 marchas sin ocupar sitio. Dentro: lista numerada en el orden en que se tocan, con botones para subir, bajar y quitar cada una, y un campo para añadir otra (Enter o botón "+"). Si hay muchas, la lista se desplaza dentro de la tarjeta (máx. 240 px). Se guarda en `Relevo.marchas` (texto libre, hasta 80 caracteres). Pendiente: un catálogo de marchas para elegirlas en vez de escribirlas, y el **recorrido** (fase futura).
   - Tras pulsar "Sugerir", **ya no sale el mensaje "Sugerencia lista..."**: solo aparece un aviso si hay algo que decir (puestos que se quedan vacíos o trabajaderas sin descanso posible).

---

## 🤝 Equipo / invitar auxiliares (pendiente, para más adelante)

**Decidido en la sesión 13: se invita con un enlace.** El capataz crea un enlace (una clave aleatoria, no el id del paso; solo uno activo por paso; caduca a los 7 días; sirve para varias personas; se puede anular y se puede quitar a un auxiliar). Quien lo abre inicia sesión (o se registra) y ve «¿Vas a acceder al paso X? Aceptar / Rechazar». El auxiliar ve y trabaja todo el paso salvo lo que es del dueño (nombre, hermandad, color, fecha, histórico, borrar, invitar y quitar). Los costaleros que añade un auxiliar van al catálogo del dueño. Base de datos hecha en la migración 06 y pantallas hechas (pestaña «Equipo», pantalla de invitación); falta probarlo con dos cuentas (ver CHANGELOG 0.13.0). Antes: **la forma de invitar estaba por decidir** (el capataz escribe a mano el correo, o se manda un mensaje por WhatsApp, o copia un enlace para entrar). La app **nunca sugerirá un listado de correos**: la tabla interna `capataces` no la ve nadie desde la app. Para compartir hará falta una tabla `paso_miembros` y cambiar `es_mi_paso` y las políticas de las tablas que cuelgan del paso. Idea anterior: la invitación se hará por **enlace compartido por WhatsApp**. La persona abre el enlace, le aparece una alerta y debe **aceptar unirse** al paso. Requiere Supabase (login con Google) para funcionar de verdad. De momento el botón "Invitar auxiliar" es solo maqueta.
Pendiente definir qué puede hacer un auxiliar (permisos).

---

## 💰 Modelo de negocio

- App **gratuita**
- **Sin anuncios por ahora** (sesión 13, a valorar). Antes: Google AdMob con banners no intrusivos. AdMob no funciona en una web (solo en apps nativas) y la alternativa web, AdSense, exige un sitio público con contenido y aviso de cookies, y encaja mal con una herramienta de trabajo con login. Costes actuales: ninguno (Supabase y Cloudflare Pages en planes gratuitos); vigilar sus límites si crece el uso. Si algún día hay que pagar el alojamiento, ver opciones de ingresos (donativo, plan de pago para equipos grandes...)

---

## 🧭 Convenciones de código

- Inyección de dependencias con `inject()`, no por parámetros del constructor.
- Plantillas con la sintaxis nueva `@if` / `@for` (no `*ngIf` / `*ngFor`, obsoletos en Angular 22).
- Componentes standalone con carga diferida (`loadComponent`) desde `app-routing.module.ts`.

---

## 📁 Estructura de carpetas

```
src/app/
├── core/
│   ├── constants/       # Constantes (paleta de colores de los pasos)
│   ├── models/          # Interfaces y tipos TypeScript
│   └── services/        # MockDataService, PersonasService, RelevosService, AtrasService, ThemeService
│                        # + datos-prueba-relevos.ts (costaleros, ensayos y relevos de prueba)
├── shared/
│   └── components/      # Sidebar, MainLayout
└── features/
    ├── pasos/           # Lista, detalle (con sus pestañas), nuevo y editar paso
    ├── costaleros/      # Listado global (con el asistente de duplicados), nuevo costalero, costalero en un paso, editar datos personales
    ├── relevos/         # components/: tablero-relevos, selector-costalero, marcas-costalero
    └── ensayos/         # Pantalla general de ensayos, formulario de ensayo (crear/editar) y pase de lista
```

Rutas principales: `/pasos`, `/pasos/nuevo`, `/pasos/:id`, `/pasos/:id/editar`, `/pasos/:pasoId/costaleros/nuevo`, `/pasos/:pasoId/costaleros/:id`, `/pasos/:pasoId/ensayos/nuevo`, `/pasos/:pasoId/ensayos/:id/editar`, `/ensayos`, `/ensayos/:id/lista`, `/costaleros`, `/costaleros/:id/editar`.

---

## ❓ Preguntas pendientes de responder

Dudas abiertas. Mientras no se respondan, el comportamiento actual es el que se indica.

1. **Aumentar el nº de relevos ("se ponen al final")**: hoy los nuevos se añaden **al final de los de en medio, justo antes de la Entrada**, y la Entrada sigue siendo el último relevo (así no se pierde lo que ya tenía). ¿Querías eso, o que se añadan **después** de la Entrada (la antigua Entrada pasaría a ser un relevo de en medio y el nuevo último sería la Entrada)?
2. **Trabajadera "doblada"**: se ha definido como tener **al menos el doble** de costaleros activos que puestos (6 para 3). ¿Qué hacer con los casos intermedios (4 o 5 para 3 puestos) y con los que superan el doble (7 para 3)? Hoy los intermedios se tratan como una trabajadera normal (rotan por carga) y los que superan el doble como doblada (entran los que no estuvieron en el relevo anterior; sobran algunos).
3. **Doblada + número impar de relevos**: con A, B, A, B, A la Entrada sería la misma cuadrilla que la Salida y chocaría con "quien no hace la Salida hace la Entrada". Hoy **gana la regla de la Entrada**, así que puede haber dos relevos seguidos con la misma cuadrilla justo antes de la Entrada. ¿Es lo que quieres?
4. **"Quien no hace la Salida hace la Entrada"**: solo se aplica cuando el otro extremo ya tiene gente colocada, y si no caben en la trabajadera se quedan fuera sin más aviso que "puestos sin cubrir". ¿Quieres un aviso tipo "N costaleros no han entrado en ningún relevo"?
5. **Asistencia en la sugerencia**: ya está decidido que se premia la asistencia **antes** que los pasos que saca. Sigue abierta la duda de si debe pesar más que la carga de relevos y el descanso (hoy desempata después de ellos): ¿debe pesar más, por ejemplo no sugerir nunca a quien falte mucho a los ensayos?
6. **Datos de prueba del Gran Poder**: se interpretó "unos cuantos relevos con gente y otros costaleros fuera" como Salida, Relevo 1 y Entrada con gente y los costaleros de las trabajaderas 6 y 7 fuera de todos (y las trabajaderas 1 a 5 con 8 costaleros para 6 puestos para que roten). ¿Es lo que esperabas?
7. ~~**Duplicados**~~ **Hecho (sesión 11):** el asistente revisa los grupos de 3 o más fichas de dos en dos y guarda cada pareja descartada (en Supabase desde la sesión 13). Hay una tercera ficha de prueba de Antonio García Pérez.
8. **Orden de los puestos** dentro de una trabajadera: hoy el capataz coloca libremente. ¿Debe haber una opción para ordenar por calzo?
9. ~~**Varias cuentas de capataz**~~ **Decidido:** cada capataz ve solo su propio catálogo de costaleros (privados). Ver "Roles de usuario".
10. ~~**Auxiliar que es capataz en otro paso**~~ **Decidido:** el capataz dueño del paso original **no** puede prohibir que se copien sus costaleros. No son datos sensibles (no se pide DNI), el objetivo es facilitar la vida a los capataces y el auxiliar ya puede ver esos datos en su paso.
11. **Vincular la misma persona entre cuentas** por el teléfono: de momento no se hace (cada catálogo es independiente). ¿Alguna vez debe poder saberse que dos capataces tienen al mismo costalero?
12. **Fallo en "Cristo del Perdón"** (Salida y Relevo 1 con los mismos costaleros): el capataz **ya vio los relevos con nombres completos y los da por buenos**, pero notó que un costalero de la trabajadera 1 salía en 3 de los 4 relevos y quiso ver la asistencia al lado del nombre (hecho, ver cuadrícula). Explicación: la trabajadera 1 tiene 5 costaleros para 3 puestos y 4 relevos = 12 puestos, así que dos de ellos tienen que salir 3 veces. El paso 4 ahora tiene 3 ensayos pasados con asistencia para que se vea cómo influye. Pendiente de que lo confirme tras probar la nueva versión. **Actualización (sesión 10):** el capataz revisó los relevos paso por paso (trabajadera 1 correcta; en la 2, Rivas con justificada tenía menos relevos que Salcedo con falta sin justificar; en la 3 y la 4 quería la Entrada para quien fue a todos los ensayos) y se rehízo la sugerencia con esas reglas (ver "Sugerir relevo"). Sigue pendiente que lo confirme tras probar la versión nueva.
13. ~~**Peso de "pasos que saca"**~~ **Decidido:** se premia siempre la asistencia y el compromiso: **primero la asistencia y después los pasos que saca** (es el orden actual de la sugerencia).
14. ~~**Menú en el móvil**~~ **Decidido:** se queda arriba. Probado en el móvil: se ve y funciona bien.
15. ~~**Cuadrícula con iniciales**~~ **Obsoleta (sesión 10):** se borró la vista con iniciales junto con la pestaña antigua; solo queda el nombre completo.
16. ~~**Funcionalidad de relevos en revisión**~~ **Decidido (sesión 10):** el capataz se queda con la pestaña nueva (todos los relevos a la vez, acciones como iconos en cada tarjeta, sin iniciales). La pestaña original ("tarjetas + editor por relevo"), su página de editor (`/pasos/:pasoId/relevos/:id`) y las miniaturas se han borrado. Motivo de la decisión: el editor por relevo obligaba a recordar quién estaba en el anterior y se perdía el hilo al navegar.

---

## 🔮 Pendiente / Futuro

- [ ] **Instrucciones para «Añadir a pantalla de inicio» (sesión 13):** como no habrá app de Android ni de iOS, la forma de tener la app en el móvil es instalarla desde el navegador. Falta explicar cómo hacerlo, sobre todo en iPhone, donde no sale ningún aviso: en Safari, botón Compartir → «Añadir a pantalla de inicio»; en Android con Chrome, menú ⋮ → «Instalar aplicación» o «Añadir a la pantalla de inicio». Ideas: una ayuda en la pantalla de login o en el menú, con pasos distintos según el dispositivo (detectado por el navegador) y que no salga si la app ya está instalada; y una página de ayuda con capturas para mandar por WhatsApp. **Revisado ya:** `manifest.webmanifest` tiene nombre, `display: standalone` y colores, pero (1) los iconos son archivos `.webp` y el manifiesto los declara como `image/png`: hay que corregir el tipo o usar PNG, y (2) **falta el icono para iPhone** (`<link rel="apple-touch-icon">` en `index.html`; iOS no usa los iconos del manifiesto y, sin él, pone una captura de pantalla como icono). Mejor hacerlo cuando la web esté publicada (DESPLIEGUE.md)

- [ ] **Publicar la web (sesión 13):** todavía no está subida a internet. Guía con la recomendación (Cloudflare Pages, gratis y con uso comercial permitido), los pasos y qué configurar en Supabase y Google en `DESPLIEGUE.md`. Hace falta para los enlaces de invitación reales, la verificación de marca de Google y usar la app sin instalar el APK

- [x] **Pantalla de perfil (sesión 14):** `features/auth/pages/perfil/perfil.page`. Ruta `/perfil` dentro del layout principal. Muestra foto de Google (o iniciales), nombre, email, «Cuenta de Google» con el logotipo y el botón «Cerrar sesión» (con confirmación). La flecha «volver» lleva a «Mis Pasos». Versión de la app al final

- [x] **Botón «Cerrar sesión» (sesión 13):** hecho en el pie del menú lateral (`SidebarComponent`), pendiente de probar
- [ ] **Pantalla de permisos de Google (sesión 13):** muestra el dominio de Supabase y da poca confianza. Elegida la verificación de marca en Google (gratis); pasos en `GOOGLE-LOGIN-MARCA.md`. Necesita dominio propio, página de inicio y política de privacidad
- [ ] **Foto del paso (sesión 12):** se quitó el campo `imagen_url` porque ninguna pantalla permitía poner una imagen. Si se quiere, hay que añadir la pantalla para elegirla, subirla a Supabase Storage (plan gratuito: 1 GB) y volver a crear la columna con `alter table public.pasos add column imagen_url text`
- [ ] **Campos de auditoría (sesión 12):** en todas las tablas, `idate` (fecha de inserción), `iuser` (quien inserta), `udate` (fecha de modificación) y `uuser` (quien modifica). Sustituyen a `created_at`/`updated_at`. `iuser` y `uuser` se rellenan con un trigger en la base de datos usando `auth.uid()`, porque la clave pública de Supabase permite llamar a la API sin pasar por la app. Va en `supabase/schema.sql` (fase 1)
- [x] ~~**Fecha de procesión por defecto (sesión 12)**~~ **Hecho:** si no se indica, se pone el **siguiente 1 de junio posterior a hoy** (hoy 15/12/2026 o 10/01/2027, pone 01/06/2027). Se muestra un texto explicando qué fecha se pone, que al llegar esa fecha el paso pasa a histórico y que se puede cambiar editando el paso. Se descarta el 31/12 porque un paso creado en noviembre pasaría a histórico antes de su Semana Santa. "Histórico" = `fecha_procesion < hoy` (sin campo de estado)
- **Regla (sesión 12): un paso histórico es de solo lectura.** No se añaden costaleros ni se modifican ensayos, relevos ni datos del paso. Si se añade una pantalla o acción que modifique un paso, hay que ocultarla con `esHistorico` y proteger su ruta con `pasoEditableGuard`
- **Reglas de copiar y archivar (sesión 12):** al copiar un paso se elige entre color, trabajaderas, ensayos (solo descripción y lugar, sin fecha) y número de relevos (vacíos, necesita las trabajaderas). **Nunca se copian costaleros ni asistencias** (quien no se presente a la igualá no es baja ni forma parte de la cuadrilla). Pasar a histórico a mano se hace desde la ficha del paso (con confirmación) y se puede reabrir mientras no haya pasado la fecha de procesión; `MockDataService.esHistorico()` mira `historico_manual` y `fecha_procesion < hoy`
- **Límites de texto (sesión 12):** nombre, apellidos y alias de persona 100; teléfono 30; nombre del paso 150; hermandad 250; descripción de ensayo, lugar y calles 150; cada marcha 150; motivo de cancelación del ensayo 100; notas y motivos 2000. Están en `supabase/schema.sql` (checks) y como `maxlength` en los formularios: cambiar los dos a la vez. Los campos de formulario llevan además un contador discreto (`appContador`, visible solo al 80 % del límite); para ponerlo en otro campo: `maxlength` + `appContador` y añadir `ContadorCaracteresDirective` a los `imports` del componente
- [x] ~~**Pasos históricos (sesión 12):**~~ **Hecho (sesión 12), ver CHANGELOG 0.12.0.**
- [x] ~~**Pasar un paso a histórico a mano (sesión 12):**~~ **Hecho (sesión 12), ver CHANGELOG 0.12.0.**
- [x] ~~**Sugerir paso al crearlo (sesión 12):**~~ **Hecho (sesión 12), ver CHANGELOG 0.12.0.**
- [ ] **Publicar solo como web (sesión 12):** no se pagarán las cuentas de Google Play ni App Store. Se mantienen `android/` y Capacitor sin tocar. Hosting gratuito (Cloudflare Pages, Netlify o GitHub Pages). AdSense (banner discreto) se valorará al final: pide dominio propio, política de privacidad y consentimiento de cookies
- [x] ~~**Ping automático a Supabase (sesión 12)**~~ **Hecho:** esquema ejecutado, secrets creados y workflow probado en verde (`.github/workflows/supabase-ping.yml`, cada 3 días). Si GitHub lo desactiva por 60 días sin actividad, reactivarlo desde la pestaña Actions. Falta hacer copias de seguridad
- [x] ~~**Botón atrás del móvil = flecha "volver" de cada pantalla**~~ **Hecho (sesión 10):** ahora el botón atrás va a la pantalla "padre" (la misma que la flecha de cada pantalla) con un mapa en `rutaPadre` (`core/utils/navegacion.ts`).
- [x] ~~**Build de producción roto por los límites de estilos**~~ **Arreglado (sesión 10) subiendo el límite:** el presupuesto `anyComponentStyle` de `angular.json` (configuración `production`) pasa de 2 kB (aviso) / 4 kB (error) a **9 kB (aviso) / 12 kB (error)**. Con eso `npx ng build` compila sin errores ni avisos; los componentes más grandes ocupan unos 9 kB (pestaña de relevos 8,9 kB, detalle de paso 8,6 kB). Sigue pendiente probar el APK de producción firmado antes de Google Play.
- [ ] **Estilos repetidos: sacarlos a un archivo común (sin código duplicado).** El límite de estilos se ha subido, pero el motivo de fondo es que cada pantalla lleva sus propios estilos y muchos se repiten (botones `.btn-primary`/`.btn-outline`, tarjetas de formulario `.form-card`, campos `.field`, cabeceras `.page-header`/`.page-title`/`.page-subtitle`, avisos, estados vacíos, chips, versión móvil de `.page-container`). Plan: 1) listar lo repetido comparando los `.scss` de las pantallas (los mayores: detalle de paso 10 kB, pestaña de relevos 10 kB, editar paso 8,5 kB, lista de ensayos 8,4 kB, nuevo costalero 8,2 kB, lista de costaleros 7,8 kB, nuevo paso 7,5 kB, detalle de costalero 7 kB, menú lateral 5,9 kB, formulario de ensayo 5,2 kB, pase de lista 5 kB), 2) moverlo a estilos globales (`src/global.scss` o `src/theme/`, con variables `--mc-*`) o a componentes compartidos, 3) borrar los duplicados de cada pantalla, 4) comprobar pantalla por pantalla que no cambia el aspecto (navegador y móvil), 5) bajar de nuevo el límite de `anyComponentStyle` (por ejemplo a 6 kB de aviso / 8 kB de error). Riesgo: que un cambio de aspecto pase desapercibido al unificar estilos casi iguales; hacerlo de una pantalla en una pantalla
- [ ] Decidir si la carpeta `android/` se sube a git
- [x] ~~**Flecha "volver" siempre visible**~~ **Hecho (sesión 10), en todas las pantallas con flecha.** `VolverFijoComponent` (`shared/components/volver-fijo/`): barra estrecha (34 px) pegada arriba mientras se hace scroll (`position: sticky` dentro de `.main-content`; en móvil, justo debajo de la barra del menú). Va como primer elemento de cada pantalla y sustituye al enlace "volver" normal: detalle del paso, editar paso, nuevo paso, detalle de costalero, editar costalero, nuevo costalero, crear/editar ensayo y pase de lista. Las pantallas raíz (Mis Pasos, Costaleros, Ensayos) no la llevan. En el paso 2 de "Nuevo paso" se mantiene el botón interno "Volver a datos del paso". **Regla para pantallas nuevas:** poner `<app-volver-fijo>` con el mismo destino que `rutaPadre` (ver "botón atrás")
- [ ] **Pasos externos al crear un costalero nuevo**: hoy "Otros pasos que saca (fuera de tu cuadrilla)" solo se edita en la ficha de la persona (Editar costalero); no se pregunta al añadirlo en un paso
- [ ] **Hacer commit**: todo el trabajo de la sesión 8 (duplicados, relevos, APK, datos de prueba) está sin commit en git
- [ ] `ng test` no arranca (no encuentra `vitest`): revisar la versión de vitest con Angular 22
- [x] ~~Conectar Supabase (esquema SQL, RLS) y sustituir los datos de prueba~~ **Hecho (sesión 13):** todos los datos se guardan en Supabase
- [ ] Login con Google y protección de rutas
- [ ] Equipo: invitación de auxiliares por enlace de WhatsApp + permisos
- [x] Fusionar costaleros duplicados desde el listado global (asistente "¿son la misma persona? / ¿cuál es el correcto?"). Falta guardar las decisiones y tratar grupos de 3 o más fichas de dos en dos
- [ ] **Decidir cómo tratar los años / temporadas.** Hoy los datos no tienen idea de temporada: los ensayos solo tienen fecha y la pantalla de Ensayos enseña todos los guardados. Pendiente decidir si hace falta un selector de año (ensayos de la temporada actual vs histórico) y si la nómina de costaleros y las bajas también deben ir por temporada
- [x] Fechas y meses en español (hecho: idioma `es` registrado en `app.module.ts`)
- [ ] **Menú "Trabajaderas"** (decidir): hoy no lleva a ninguna pantalla (redirige a Mis Pasos) y nació como hueco de la primera maqueta, sin un uso concreto. Las trabajaderas pertenecen a un paso y ya se gestionan dentro de cada uno (detalle y editar). Propuesta: quitarlo del menú y reservar la idea para el futuro mapa visual de colocación y los relevos, que irían dentro de cada paso
- [ ] **Menú "Auxiliares"** (decidir): hoy redirige a Mis Pasos. Idea: vista global del equipo con todos los auxiliares de todos tus pasos, a qué pasos tiene acceso cada uno, invitaciones pendientes, invitar a varios pasos de una vez y quitar accesos. Complementa la pestaña "Equipo" de cada paso. Depende de Supabase y de la invitación por WhatsApp; decidir si el enlace se queda o se quita hasta entonces
- [ ] Relevos (guardar en Supabase: hecho en la sesión 13): decidir si el orden de los puestos debe seguir el calzo; exportar/compartir los relevos (imagen o PDF)
- [ ] Mapa visual de colocación en el paso
- [ ] Recorrido de procesión y catálogo de marchas (las marchas de cada relevo ya se pueden apuntar a mano)
- [ ] Notificaciones push (recordatorio de ensayo)
- [ ] Exportar datos (PDF de la cuadrilla, lista de asistencia)
- [ ] **Analítica web (sesión 13, se quiere poner):** recomendado Cloudflare Web Analytics (gratis, sin cookies, entiende las páginas de una app de una sola página, un solo script y se activa desde el panel de Cloudflare al publicar la web). Para el uso real de la app (cuántos capataces, cuántos pasos, cuándo entraron) bastan consultas a la base de datos. Google Analytics 4 si se necesitan eventos o embudos, con aviso de cookies. Decidir tras publicar la web (DESPLIEGUE.md)
- [x] ~~AdMob~~ **Descartado por ahora** (sin anuncios; ver «Modelo de negocio»)
- [ ] Plataforma iOS (App Store)

---

## 📱 Probar en el móvil (APK de pruebas)

Requisitos ya instalados en el PC: JDK 21 (Amazon Corretto, `C:\Program Files\Amazon Corretto\jdk21.0.13_0`) y Android SDK en `%LOCALAPPDATA%\Android\Sdk` (plataforma `android-36`, build-tools 36.0.0). Capacitor 8 compila contra la API 36.

Para generar un APK nuevo (en PowerShell, desde la raíz del proyecto):

```powershell
$env:JAVA_HOME = "C:\Program Files\Amazon Corretto\jdk21.0.13_0"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
npx ng build --configuration development
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

El APK queda en `android\app\build\outputs\apk\debug\app-debug.apk`. Para tenerlo con el nombre que se pasa al móvil, se copia como **`mi-cuadrilla.apk`** en la misma carpeta (firmado con la clave de depuración: sirve para probar, no para Google Play):

```powershell
Copy-Item android\app\build\outputs\apk\debug\app-debug.apk android\app\build\outputs\apk\debug\mi-cuadrilla.apk -Force
```

Hay que repetirlo y reinstalar tras cada cambio. Los datos siguen siendo de prueba en memoria: al cerrar la app vuelven al estado inicial.

Notas:
- **Pestañas de un paso en el móvil:** la barra de pestañas (Trabajaderas, Ensayos, Relevos, Equipo) **se desliza hacia los lados** y la pestaña elegida se centra a la vista, porque ya no caben todas.
- **Android (zona segura):** la app se dibuja a pantalla completa, también bajo la barra de estado y la de gestos. La barra superior del móvil usa `env(safe-area-inset-top/bottom)` para dejar sitio y el contenedor principal (la zona con scroll) **empieza justo debajo de ella con un margen superior** (no con relleno), para que las barras `sticky` de las pantallas (flecha "volver") se peguen debajo de la barra del menú y no queden flotando más abajo. los botones del menú tienen zona táctil de 44 px. En `capacitor.config.ts`, `SystemBars.style = 'DARK'` pone los iconos claros sobre el fondo oscuro.
- **Android (botón atrás):** lo gestiona `AppComponent` con `@capacitor/app`. 1) Si hay una ventana emergente abierta, la cierra (`AtrasService`: asistente de duplicados, selector de costalero y el paso 2 de "Nuevo paso" se registran ahí). 2) En **Mis Pasos** pregunta **"¿Salir de la aplicación?"** (Quedarme / Salir; el botón atrás con el aviso abierto equivale a "Quedarme"). 3) En cualquier otra pantalla va a su **pantalla padre**, la misma a la que lleva su flecha "volver": de editar un costalero al listado (por el `origen` de la URL), del listado a Mis Pasos, de un paso a Mis Pasos, de editar/crear un ensayo a la pestaña Ensayos de su paso, etc. (mapa en `rutaPadre`; si se añade una pantalla nueva hay que añadirla ahí). **No se usa el historial del móvil**: guarda todas las pantallas visitadas y obligaba a recorrerlas todas. La navegación sustituye la entrada del historial (`replaceUrl`) para que no crezca. El `hardwareBackButton` de Ionic está desactivado (`app.module.ts`) para que no compita. **Sin zone.js:** la app no lo usa (no está en `package.json`), así que lo que cambia fuera de un clic de la plantilla no se repinta solo. Por eso `confirmandoSalida` y la ruta activa del menú son **señales** y, tras cerrar una ventana con el botón atrás, se llama a `ApplicationRef.tick()`. **Regla para el código nuevo:** si algo cambia desde un evento que no es de la plantilla (botón atrás, `ResizeObserver`, temporizadores, plugins de Capacitor), usar señales o `markForCheck()`.
- Se usa `--configuration development` para el APK de pruebas: es más rápido y no aplica los presupuestos de tamaño. El build de producción (`npx ng build`) también compila desde la sesión 10 (ver "Pendiente / Futuro"); aun así, para Google Play habrá que generar y firmar el APK/AAB de producción.
- La carpeta `android/` está sin versionar en git (decidir si se sube).
- `ng test` no arranca en este entorno (dice que no encuentra `vitest` aunque está instalado).

---

## 🔑 Variables de entorno necesarias

```
SUPABASE_URL=            (ya puesta en environment.ts: supabaseUrl)
SUPABASE_ANON_KEY=       (ya puesta en environment.ts: supabaseKey, clave «publishable»)
FIREBASE_API_KEY=
FIREBASE_APP_ID=
ADMOB_APP_ID=
```

> Configurar en `src/environments/environment.ts` y `environment.prod.ts`. Supabase ya está puesto en los dos (proyecto `acuxcxgxbficqcbjgwyw`). La clave «publishable» es pública y puede estar en git; **nunca** poner aquí la «secret» ni la `service_role`.
