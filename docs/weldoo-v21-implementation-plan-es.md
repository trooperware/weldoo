> Estado vigente18-10-2026: Jobs J01–J09, A01–A06 y M01 validados. S01 implementada/revisada localmente, pendiente de validación. S02 no iniciada; local y una tarea por vez. Automatización PAUSED. Los estados inferiores anteriores son históricos.

# Plan de adaptación de Weldoo al prototipo v21

Este plan organiza la adaptación de la aplicación a v21 por áreas y entregas pequeñas. La primera entrega será Base y Home. Después se construirá el perfil propio y se conectarán sus pestañas a Network, Events, Jobs y Academy conforme se cierre cada área.

La revisión inicial del 4 de octubre de 2026 compara el prototipo y el changelog con el código local. «Existe» significa que se ha localizado implementación; no confirma que las migraciones estén aplicadas ni que el flujo esté validado en el entorno de destino. Las entregas implementadas después de esa revisión se recogen en el registro de avance, con su evidencia y limitaciones.

## Referencias y alcance

- Referencia visual y de interacción: [prototipo v21](../../prototype/weldoov21/weldoo-v21.html).
- Cambios desde v19, fechado el 29 de septiembre de 2026: [changelog v21](../../prototype/weldoov21/weldoo-v21-changelog.docx).
- Estructura histórica de tareas: [plan por épicas en inglés](weldoo-epics-task-plan-en.md) y [plan por épicas en catalán](weldoo-epics-task-plan-ca.md).
- Implementación de producto: `app/src/`. El HTML sirve como referencia, sin trasladar su manipulación del DOM ni sus datos demo a la aplicación.

Este documento fija la secuencia de adaptación a v21. Los planes anteriores conservan sus tareas e identificadores. La sincronización actual de Jira lee el plan por épicas en inglés y asigna identificadores según la posición de las tareas: no reordenarlas ni insertar tareas entre ellas sin revisar esa correspondencia. Las unidades de este documento son locales; aún no tienen tickets asociados.

**Autorización de continuidad (18 de octubre de 2026):** el usuario pide seguir con las tareas locales sin esperar validación entre unidades y registrar su duración. No implica aceptación de E14 ni de las entregas siguientes. Registro e informe: [trabajo continuo](v21-continuous-work-report.md); sin deploy ni migración remota.

## Estados de trabajo

| Estado | Significado |
|---|---|
| Existe | Hay código aprovechable; verificar funcionamiento y entorno antes de cerrar. |
| Parcial | Existe una parte de la interfaz o del flujo, pero falta funcionalidad o persistencia. |
| Pendiente | No se ha localizado la implementación necesaria para v21. |
| Pendiente de decisión | Hace falta concretar una regla de producto antes de implementar esa parte. |
| Validado | Flujo comprobado en el entorno indicado, con evidencia y limitaciones registradas. |

## Punto de partida comprobado

| Área | Evidencia en el código | Diferencia con v21 |
|---|---|---|
| Navegación | `src/components/app/app-shell.tsx`, `app-shell-nav.tsx` y `mobile-profile-drawer.tsx`: cabecera, menú, barra móvil y drawer existentes. | B01/B02 revisadas localmente; B03 completa en local el menú y My Activity con Posts, Comments, Reactions y Saved privados, validada por el usuario. |
| Feed | `src/components/feed/feed-list.tsx`: carga progresiva, deduplicación, reintento y fin de lista. | Comprobar paridad y conservar el comportamiento; no crear otra carga progresiva. |
| Publicación | `src/components/feed/post-composer.tsx` y `src/app/api/feed/posts/route.ts`: texto y fotos con persistencia. | Video tiene selección y vista previa, pero su envío termina localmente sin publicar. Repost y compartir requieren trabajo separado. |
| Home | `src/app/page.tsx`: perfil real, feed, sugerencias a partir de autores y eventos escritos en el código. | La Home visible de v21 muestra Invite members en la derecha; hay que sustituir esa composición y definir la invitación funcional. |
| Perfil | `src/components/profile/public-profile-layout.tsx` y rutas de profesionales, empresas y centros. | Faltan pestañas del perfil propio y el modelo ampliado de roles, competencias, certificación y tipos de negocio. |
| Network | Directorio, filtros, invitaciones y acciones en `src/lib/network/queries.ts` y `src/app/api/network/connections/`. | Filtros técnicos de v21 y conexiones en común; People debe usar conexiones aceptadas, no el número de contactos en común. |
| Mensajes | Inbox, consultas, API y migraciones `0010` a `0013` y `0016`. | Reutilizarlo desde People; comprobar migraciones, permisos y conversaciones reales en destino. |
| Notificaciones | Servicio de eventos, popover, contador y suscripciones en componentes de la cabecera; migraciones `0014` y `0015`. | Mantenerlo al ajustar navegación; verificar actualización y lectura con dos usuarios. |
| Jobs | `src/app/jobs/page.tsx`: listado y detalle dividido, filtros, guardado y candidatura; gestión de empresa existente. | Ajustar filtros/requisitos técnicos y conectar la pestaña Jobs del perfil según el rol. |
| Events | Listado, detalle e interés mediante el modelo compartido de cursos y eventos. | Filtros avanzados, calendario y gestión por roles; interés no equivale a inscripción confirmada. |
| Academy | Catálogo, detalle, interés, guardado y gestión de centro existentes. | Filtros de v21 y Courses en perfil; aprendizaje, editor de cursos y certificados son ampliaciones. |
| Settings | Página con estructura y herramientas específicas de cuenta/importación. | Preferencias y pestañas funcionales pendientes; no confundir botones visibles con preferencias guardadas. |

Algunas guías históricas hablan de paginación manual, Video compartiendo el editor de texto o mensajes pendientes. Para planificar v21 prevalece la evidencia de código indicada aquí; esas guías no prueban el estado actual del entorno.

## Secuencia por áreas

| Orden | Área | Entregas | Dependencias y cierre |
|---|---|---|---|
| 0 | Base y navegación | Estilos compartidos y cabecera; revisión móvil; transición del menú. | Mantener destinos existentes hasta que estén disponibles perfil y My Activity. |
| 1 | Home | Composición y perfil; editor de publicaciones; tarjetas y estados; invitación; verificación integrada. | El bloque visual se cierra sin depender de correo, vídeo alojado o repost. |
| 2 | Perfil | Cabecera y About; roles y competencias; estado y tipos de negocio; estructura de pestañas. | Datos propios y públicos separados. Las pestañas se completan con las áreas siguientes. |
| 3 | Network y People | Tarjetas/invitaciones; filtros técnicos; conexiones en común; People y Message. | Reutilizar conexiones y mensajes existentes; verificar permisos entre dos usuarios. |
| 4 | Events | Listado/filtros; calendario; detalle; gestión; pestaña Events. | Decidir creadores y significado de interés/inscripción antes de ampliar permisos y estados. |
| 5 | Jobs | Filtros/requisitos; detalle; Jobs personal; gestión de empresa y candidatos. | Catálogos técnicos compartidos con Perfil y Network. |
| 6 | Academy y Courses | Catálogo/filtros; detalle; gestión; Courses personal. | Diferenciar guardado, interés y matrícula. Aprendizaje va en entregas adicionales. |
| 7 | My Activity y Settings | Actividad persistida; preferencias; menú definitivo; revisión transversal de mensajes/notificaciones. | Se cierra después de disponer de las fuentes reales de actividad de cada área. |

## Primera entrega Base y Home

Las unidades siguientes se ejecutan una a una. Primero se cierran V21 B01, B02 y H01 a H04, después H08. H05 a H07 son ampliaciones independientes y no bloquean el cierre visual de Home.

### V21 B01 Estilos compartidos y cabecera

Objetivo: alinear tipografía, colores, radios, sombras, alturas e iconos con v21 sin introducir cambios globales innecesarios.

Punto de partida: `src/app/globals.css`, `src/components/ui/`, `src/components/app/app-shell.tsx` y `app-shell-nav.tsx`.

Criterios de aceptación:

- Cabecera y navegación conservan Home, Network, Events, Jobs y Academy, con destino y estado activo correctos.
- Tipografía Albert Sans y estados de botones, campos, tarjetas y foco son coherentes con v21.
- Badges de mensajes y notificaciones siguen usando los datos actuales y no los contadores demo del HTML.
- Comprobar Home, Network y un detalle para detectar efectos de estilos compartidos.
- No cambiar consultas, permisos ni el modelo de datos en esta unidad.

### V21 B02 Navegación móvil y transición del menú

Objetivo: revisar la barra móvil y el drawer existentes y preparar la reorganización del menú sin perder accesos.

Criterios de aceptación:

- Barra inferior y drawer funcionan a 390 px y 760 px; contenido, teclado y zona segura no ocultan controles.
- Menú y drawer permiten cerrar, navegar y salir con teclado donde corresponda.
- My profile lleva al perfil correcto según el rol; los accesos actuales de guardados y gestión continúan disponibles.
- El menú final My profile, My Activity, Settings y Log out se activa cuando My Activity y los destinos equivalentes de las pestañas estén disponibles.
- La gestión de empresa y centro conserva una entrada accesible durante toda la transición.

### V21 B03 Menú My Activity y navegación por rol

Estado: implementada y revisada en local; validada por el usuario el 17 de octubre de 2026. Nueva unidad para cerrar la transición de B02; el código B03 no procede del changelog. [Validación B03](task-v21-b03-my-activity-menu-validation.md).

- Menú compartido en escritorio y móvil: My profile, My Activity, Settings, Log out. Retirar My Jobs y los accesos de gestión del menú, conservándolos en las pestañas privadas de Perfil por rol.
- Crear `/activity` independiente, sin nueva pestaña de Perfil, con Posts, Comments, Reactions y Saved basados en filas persistidas de la sesión autenticada.
- Paginación de diez acciones, filtros/recarga en URL, vacíos y errores recuperables. Mantener tarjetas y acciones del feed; no inventar estadísticas, matrículas, progreso ni XP.
- Revisar tres roles, visitante, teclado, móvil, cierre y salida, permisos SQL, límites de lectura, Home y regresiones de Network/People. Sin migración nueva ni deploy.
- Tras validación, proponer E01 — Composición y tarjetas de Events; la ampliación de My Activity se retomará cuando se desarrollen las fuentes de otras áreas.

### V21 H01 Composición de Home y tarjeta de perfil

Objetivo: adaptar las tres columnas de Home a la composición visible de v21.

Punto de partida: `src/app/page.tsx`, identidad de `getAppShellAuth()` y componentes de avatar existentes.

Criterios de aceptación:

- En escritorio aparecen perfil a la izquierda, publicaciones en el centro e Invite members a la derecha, con proporciones y espaciado contrastados con v21.
- Alinear avatar, nombre, titular, ubicación y Edit profile usando los datos reales del usuario y el destino de edición de su rol.
- Retirar del diseño de Home los eventos escritos en el código y las sugerencias actuales que no aparecen en la pantalla v21 de referencia.
- Mantener estados útiles para visitante, datos de perfil incompletos y feed vacío.
- No hay desbordamiento horizontal a 390, 760, 1024 y 1440 px; conservar una columna central legible al ocultar laterales.
- No copiar nombres, contadores ni fechas demo del prototipo.

La invitación funcional se resuelve en H05. Hasta entonces, el diseño debe indicar claramente su disponibilidad, sin un envío aparente ni un mensaje de éxito ficticio.

### V21 H02 Editor de publicaciones y medios

Objetivo: ajustar el editor existente al flujo de v21 y hacer explícita la situación de Video.

Punto de partida: `src/components/feed/post-composer.tsx`, subida de fotos, carrusel y API existente de publicaciones.

Criterios de aceptación:

- Share something abre el editor de texto; Photo permite selección, vista previa y texto; publicar guarda la publicación y actualiza el feed.
- Contador y validación coinciden con los límites reales del servidor; errores conservan el texto y permiten reintentar.
- Cancelar/reabrir limpia selección y vistas previas según el flujo existente; no duplica envíos.
- El flujo Video parcial no se presenta como una publicación completada. Mientras H06 esté pendiente, mostrar disponibilidad futura o una vista previa claramente identificada.
- Revisar apertura, cierre, foco y scroll del modal en móvil.
- No añadir un tipo Article ajeno a la pantalla v21 ni rehacer la publicación de fotos ya existente.

### V21 H03 Tarjetas y acciones del feed

Objetivo: ajustar autor, texto, imágenes, contadores y acciones conservando la persistencia existente.

Punto de partida: `src/components/feed/feed-post-card.tsx`, `post-text.tsx`, `post-image-carousel.tsx`, `feed-post-actions.tsx`, comentarios y controles de propietario.

Criterios de aceptación:

- Alinear tamaños, márgenes, texto expandible, imágenes y fila de acciones con v21.
- Like, comentarios y guardado afectan solo a la publicación elegida y conservan estado después de recargar.
- Edición, eliminación y reporte siguen disponibles en su ubicación y con sus permisos; no desaparecen por ajustar la fila social.
- Nombre/avatar abren el perfil del autor cuando se pueda resolver su ruta. Para empresas y centros resolver el identificador de entidad, sin asumir que siempre coincide con el perfil propietario.
- Repost y Share no se incorporan como controles activos sin función; su implementación pertenece a H07.

### V21 H04 Carga progresiva y estados

Objetivo: comprobar la implementación existente y pulir su presentación.

Punto de partida: `src/components/feed/feed-list.tsx`, `src/lib/feed/queries.ts` y `src/app/api/feed/route.ts`.

Criterios de aceptación:

- Con suficientes publicaciones se cargan varias páginas sin duplicados ni peticiones simultáneas repetidas.
- Spinner, fin de lista, feed vacío y error/reintento tienen estados claros.
- Si falla una página, se conservan las publicaciones cargadas y el reintento recupera la siguiente página.
- Publicar, comentar y actualizar interacciones no causa pérdidas inesperadas del contexto visible; corregir solo si la verificación reproduce un problema.
- No añadir una segunda estrategia de paginación para un flujo ya existente.

### V21 H05 Invitación funcional

Estado: pendiente de decisión y de implementación.

Decidir si la primera versión comparte un enlace de registro o envía correo desde Weldoo. Para correo, concretar remitente, proveedor, límites de envío y seguimiento de la invitación antes de implementar.

Criterios de aceptación cuando se ejecute:

- La acción comparte un enlace utilizable o envía mediante un servicio real; el éxito corresponde al resultado obtenido.
- Si existe envío por correo, validar dirección, permiso del usuario, límites y errores; evitar duplicados accidentales.
- No mezclar invitar a una persona externa con una solicitud de conexión a un miembro existente.
- Documentar qué se conserva y qué significa pendiente, enviada o aceptada si se introducen esos estados.

### V21 H06 Publicación real de vídeo

Estado: interfaz parcial; almacenamiento, persistencia y reproducción pendientes.

Definir formatos reproducibles, tamaño permitido, almacenamiento y política de acceso. La aceptación de un fichero en la vista previa no demuestra que el navegador pueda reproducirlo ni que esté publicado.

Criterios de aceptación cuando se ejecute:

- Subir un vídeo y publicar crea un registro persistido con el medio asociado.
- La publicación reproduce el vídeo después de recargar y desde otro usuario autorizado.
- Errores de subida/publicación mantienen una recuperación clara y no producen éxito falso; contemplar limpieza de medios huérfanos.
- Validación de tipo/tamaño, permisos y acceso a medios coinciden entre interfaz y servidor.
- Revisar las migraciones y políticas necesarias antes de activar el flujo.

### V21 H07 Compartir y repost

Estado: pendiente de implementación y de concretar el alcance de repost.

Separar en tareas sucesivas: enlace a una publicación, compartir con una conexión mediante mensajes y repost con o sin comentario. Confirmar cómo se representa la referencia al original y qué ocurre si se elimina o deja de ser visible.

Criterios de aceptación cuando se ejecute:

- El enlace abre la publicación correcta y respeta su visibilidad.
- Enviar a una conexión usa los permisos del sistema de mensajes existente.
- Repost conserva atribución y referencia al original y aparece tras recargar sin duplicados.
- La eliminación o pérdida de acceso al original tiene un estado definido y comprensible.

### V21 H08 Cierre de la primera entrega

Dependencias: B01, B02 y H01 a H04. H05 a H07 se cierran aparte.

- Revisar escritorio y móvil con profesional, empresa, centro y visitante en los flujos aplicables.
- Publicar texto y fotos; comprobar like, comentarios, guardado y los controles de propietario disponibles.
- Comprobar carga progresiva y recuperación de errores con datos suficientes.
- Verificar badges de cabecera y navegación después de los cambios compartidos.
- Ejecutar lint y build para los cambios de aplicación; añadir pruebas específicas solo cuando una regla, permiso o nuevo flujo lo requiera.
- Registrar entorno, migraciones necesarias, pasos, resultados y limitaciones. No marcar Validado si solo se ha leído el código.
- Presentar los cambios visibles y cerrar las incidencias de esta entrega antes de empezar Perfil.

## Entregas posteriores

| Área | Unidades propuestas | Criterios de cierre principales |
|---|---|---|
| Perfil | Cabecera y About; catálogos y competencias; estado y tipos de negocio; pestañas propias. | Guardado real; campos coherentes con Network/Jobs; pestañas privadas solo para el propietario; perfil público sin acceso a candidaturas ni actividad privada. |
| Network y People | Tarjetas/invitaciones; filtros por rol, tipo de soldador, posiciones, materiales, inspección y procesos; conexiones comunes; People. | Filtros persistidos en URL; vacíos claros; conexiones aceptadas verificadas; Message abre conversación autorizada. |
| Events | Filtros por tipo, fecha, país, ciudad e idioma; calendario; detalle; gestión por rol; Events personal. | Datos reales y zona horaria definida; permisos de creador; diferencia explícita entre interés e inscripción; estado del usuario persistido. |
| Jobs | Filtros de rol/ubicación/tipo/salario y técnicos; detalle/requisitos; guardados/candidaturas; gestión de empresa. | Aplicación y guardado existentes conservados; Jobs del profesional separado de ofertas/candidatos de la empresa. |
| Academy | Filtros por tipo, fecha, nivel, rol e idioma; detalle; gestión; Courses personal. | Distinguir guardado, interés y matrícula; filtros apoyados en datos existentes o migraciones planificadas. |
| My Activity | Feed de acciones reales; filtros; enlaces al contenido. | Fuentes persistidas y autorizadas; sin métricas inventadas ni reconstrucción de actividad a partir de datos demo. |
| Settings | Cuenta; notificaciones; privacidad; apariencia; navegación final. | Preferencias guardadas y consumidas donde corresponda; suscripción no promete facturación antes de implementarla. |

## Decisiones y dependencias de producto

1. **Perfil propio y público.** v21 muestra pestañas en el propio y estadísticas en perfiles ajenos. Candidaturas, eventos personales y cursos personales necesitan consultas autorizadas; no mostrarlos por reutilizar un componente público.
2. **People.** Listar conexiones aceptadas. Tener contactos en común no significa estar conectado. El botón Message debe abrir el inbox real y respetar su restricción a conexiones aceptadas.
3. **Roles y competencias.** Compartir un catálogo entre Perfil, Network, Jobs y formación. Separar competencia declarada de certificación; no convertir una marca demo en verificación oficial.
4. **Tipos de negocio.** El formulario actual de empresa no recoge la selección múltiple de v21. Revisar almacenamiento, validación y edición antes de mostrar chips persistidos.
5. **Creación de eventos.** El prototipo ofrece Create event al profesional demo; la gestión actual usa centros de formación. Hasta decidir el alcance, mantener los permisos vigentes y diseñar la ampliación como tarea específica.
6. **Interés e inscripción.** El modelo actual almacena interés. No presentar confirmación, plazas ocupadas ni asistentes reales hasta definir y persistir la inscripción.
7. **Jobs Events Courses por rol.** En profesional: elementos personales. En empresa/centro: definir también los elementos creados y sus acciones de gestión, sin perder las rutas existentes.
8. **Actividad y menú.** Retirar accesos antiguos únicamente cuando sus destinos equivalentes estén implementados. My Activity continúa como página independiente, no como pestaña adicional del perfil.

## Ampliaciones separadas de Academy

Estas entregas no forman parte del cierre del catálogo ni de la primera entrega de Home:

- Editor de cursos con capítulos, lecciones y bloques, borradores y publicación.
- Reproductor y acceso al contenido según matrícula o permiso.
- Progreso persistido, finalización y quizzes.
- Certificados con reglas de emisión y datos verificables.
- Webinars en directo con proveedor, acceso, horarios y estados de sesión.

Cada una necesita su propio modelo de datos, permisos, criterios de aceptación y validación. No estimar un plazo conjunto hasta concretar esos flujos.

## Registro de avance

| Entrega | Estado inicial | Evidencia de cierre |
|---|---|---|
| B01 Estilos compartidos y cabecera | Implementada; revisión local completada | [Validación de B01](task-v21-b01-shared-styles-header-validation.md). Navegación y menús comprobados; actualización de contadores entre dos usuarios pendiente. |
| B02 Navegación móvil y transición del menú | Implementada; revisión local completada | [Validación de B02](task-v21-b02-mobile-navigation-validation.md). Teclado, cierre, navegación y salida comprobados con la cuenta demo profesional. Gestión de empresa/centro revisada en código; prueba en teléfono físico pendiente. |
| B03 Menú My Activity y navegación por rol | Implementada localmente; validada por el usuario | [Menú definitivo y actividad privada persistida](task-v21-b03-my-activity-menu-validation.md). |
| E01 Composición y tarjetas de Events | Validada por el usuario el 17 de octubre de 2026 | [Cuadrícula, organizador, fechas y recuperación](task-v21-e01-events-composition-validation.md). |
| E02 Filtros y calendario de Events | Validada por el usuario el 17 de octubre de 2026 | [Filtros persistidos, URL, paginación y calendario](task-v21-e02-events-filters-calendar-validation.md). Migración 0022 y activación remota pendientes. |
| E03 Detalle, guardados e interés | Validada por el usuario el 17 de octubre de 2026 | [Detalle real, acciones privadas y recuperación](task-v21-e03-event-detail-actions-validation.md). Sin migración nueva ni deploy. |
| E04 Gestión y permisos de creación | Validada por el usuario el 17 de octubre de 2026 | [Gestión del centro, permisos y publicación](task-v21-e04-event-management-validation.md). Migración 0023 preparada solo en local. |
| E05 Continuidad con la pestaña Events y cierre integrado | Implementada y revisada en local; pendiente de validación del usuario | [Continuidad, privacidad y cierre local](task-v21-e05-events-integrated-validation.md). Sin migración nueva; activación remota de 0022/0023 pendiente. |
| E06 Ajuste visual de My Events al prototipo v21 | Validada por el usuario el 17 de octubre de 2026 | [Filas, acciones y totales reales](task-v21-e06-my-events-visual-validation.md). |
| E07 Composición y comportamiento de los filtros de Events | Validada por el usuario el 17 de octubre de 2026 | [Barra, paneles y continuidad](task-v21-e07-events-filter-design-validation.md). |
| E08 Ajustes visuales del detalle de Events | Validada por el usuario el 17 de octubre de 2026 | [Geometría, jerarquía y adaptación responsive](task-v21-e08-event-detail-visual-validation.md). |
| E09 Formulario específico de creación de eventos | Validada por el usuario el 18 de octubre de 2026 | [Formulario, validación, persistencia y continuidad](task-v21-e09-event-creation-form-validation.md). |
| E10 Portada de Events en creación, tarjetas y detalle | Validada por el usuario el 18 de octubre de 2026 | [Carga privada, persistencia, presentación y permisos](task-v21-e10-event-cover-validation.md). Migración 0024 y flag separado, sin activación remota. |
| E11 Público objetivo y expectativas de Events | Validada por el usuario el 18 de octubre de 2026 | [Roles, puntos ordenados, edición, detalle y permisos](task-v21-e11-event-content-validation.md). Migración 0025 y flag separado, sin activación remota. |
| E12 Agenda estructurada y ponentes de Events | Validada por el usuario el 18 de octubre de 2026 | [Programa persistido, compatibilidad, edición y detalle](task-v21-e12-event-program-validation.md). Migración 0026 y flag separado, sin activación remota. |
| E13 Ubicación y dirección de Events | Validada por el usuario el 18 de octubre de 2026 | [Dirección opcional, enlace Maps, edición y detalle](task-v21-e13-event-location-validation.md). Migración 0027 y flag separado, sin activación remota. |
| E14 Plataforma de Events virtuales | Implementada en local; pendiente de validación del usuario | [Selector explícito, enlace existente, edición y detalle](task-v21-e14-event-platform-validation.md). Migración 0028 y flag separado; sin generación automática de salas ni activación remota. |
| E15 Compartir Events y copiar enlace | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-e15-event-share-validation.md). Tiempo medido en el informe continuo. |
| E16 Exportación de Events al calendario | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-e16-calendar-export-validation.md). Tiempo medido en el informe continuo. |
| E17 Revisión integrada de Events y pendientes | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-e17-integrated-events-review.md). Tiempo medido en el informe continuo. |
| J01 Composición, tarjetas y navegación de Jobs | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-j01-jobs-composition-validation.md). Tiempo medido en el informe continuo. |
| J02 Filtros, búsqueda y paginación de Jobs | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-j02-jobs-discovery-validation.md). Tiempo medido en el informe continuo. |
| J03 Detalle, compartir y retorno de Jobs | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-j03-job-detail-validation.md). Tiempo medido en el informe continuo. |
| J04 Gestión de Jobs y permisos de candidatura | Implementada y revisada en local; aceptación del usuario pendiente | [Evidencia](task-v21-j04-jobs-management-validation.md). Tiempo medido en el informe continuo. |
| H01 Composición de Home y tarjeta de perfil | Implementada; revisión local completada | [Validación de H01](task-v21-h01-home-composition-validation.md). Composición y tamaños comprobados; identidad y edición verificadas con la cuenta demo profesional. Invitación desactivada hasta H05. |
| H02 Editor de publicaciones y medios | Implementada; revisión local completada | [Validación de H02](task-v21-h02-post-composer-validation.md). Foco, límites, selección, cambios de paso y reintentos comprobados; Video identificado como vista previa. Incidente de prueba retirado con autorización. |
| H03 Tarjetas y acciones del feed | Implementada; revisión local completada | [Validación de H03](task-v21-h03-feed-cards-validation.md). Tarjetas, opciones y enlaces de autor revisados; errores y recarga comprobados con datos aislados. Fechas de hidratación corregidas. |
| H04 Carga progresiva y estados | Implementada; revisión local completada | [Validación de H04](task-v21-h04-feed-loading-validation.md). Carga sin duplicados, errores/reintentos y conservación de páginas, borradores y posición comprobados con datos aislados. |
| H08 Cierre de Base y Home | Revisión local completada; validación real por roles pendiente | [Revisión integrada H08](task-v21-h08-base-home-validation.md). Interfaz de cuatro roles, acciones aisladas y recorridos reales de Demo User; corregidos refresco de contadores, error de notificaciones y cabecera incompleta en edición. Pendientes empresa/centro reales, Storage y contadores entre usuarios. |
| P01 Cabecera y About de Perfil | Implementada; revisión local completada | [Validación de P01](task-v21-p01-profile-header-about-validation.md). Tres tipos de perfil, propietario/ajeno/conectado/visitante, textos largos, vacíos, imágenes y guardados aislados comprobados. Perfil y enlace a edición revisados con Demo User real; persistencia remota por roles pendiente. |
| P02 Roles competencias y estado profesional | Implementada; revisión local completada; activación pendiente | [Validación de P02](task-v21-p02-professional-roles-skills-validation.md). Roles y declaraciones separados, valores antiguos conservados, guardado atómico y RLS probados en PostgreSQL temporal. Aplicar migración 0017 y activar configuración privada tras revisión en el entorno de destino. |
| Invitación H05 | Pendiente de decisión | Pendiente de definir canal. |
| Vídeo H06 | Parcial | Vista previa en código; falta publicación real. |
| Compartir y repost H07 | Pendiente | Pendiente de definir repost y ejecutar tareas. |
| P03 Empresa y centro | Implementada y revisión local completa; activación pendiente | Situación y tipos múltiples, guardado atómico, conservación de datos e IDs, permisos y móvil comprobados con PostgreSQL temporal. [Validación y activación](task-v21-p03-organisation-status-business-types-validation.md). |
| P04 Pestañas del perfil propio | Implementada; revisión local completada; lectura real profesional comprobada en P05 | Cinco pestañas, conexiones aceptadas, contenidos creados según rol y actividad personal separada. Autorización en servidor/RLS, paginación, errores y móvil comprobados. [Validación de P04](task-v21-p04-own-profile-tabs-validation.md); empresa/centro reales pendientes. |
| P05 Cierre de Perfil | Revisión integrada local completada; validación remota por roles y activación pendientes | 120 casos de páginas, guardados integrados en PostgreSQL temporal, 48 vistas de interfaz y recorridos de lectura con Demo User real. Corregidos fallos de carga del perfil profesional y vacíos de actividad. [Validación de P05](task-v21-p05-profile-integrated-validation.md). |
| N01 Composición y tarjetas de Network | Implementada; validada por el usuario el 17 de octubre de 2026 | Diseño, portadas/avatares, etiquetas reales, controles existentes y errores recuperables. Corregidas conservación de filtros y paginación. [Validación de N01](task-v21-n01-network-composition-cards-validation.md). |
| N02 Filtros técnicos y recuperación | Implementada y revisada localmente; pendiente de validación del usuario | Seis grupos compartidos con Perfil, OR/AND, URL múltiple, valores antiguos y certificación separada. Consultas por lotes, pruebas SQL y vista de ejemplo sin activar Supabase. [Validación de N02](task-v21-n02-network-technical-filters-validation.md). |
| N03 Invitaciones, conexiones y contactos en común | Implementada; validada por el usuario el 17 de octubre de 2026 | Acciones y recuperación, invitaciones paginadas y fuente autorizada de contactos compartidos. Migración 0019 y activación remota pendientes. [Validación N03](task-v21-n03-network-connections-validation.md). |
| N04 Continuidad con People y Message | Validada por el usuario el 17 de octubre de 2026 | People con miembros activos, Message al inbox existente, retirada confirmada y permisos de chat directo. Migración 0020 local pendiente de aplicar. [Validación N04](task-v21-n04-people-message-validation.md). |
| N05 Cierre integrado de Network y People | Revisión integrada local completada; pendiente de validación del usuario | [Recorridos, evidencias y activaciones pendientes](task-v21-n05-network-people-integrated-validation.md). |
| N06 Ajuste visual de People al prototipo v21 | Validada por el usuario el 17 de octubre de 2026 | [Composición, permisos y revisión local](task-v21-n06-people-visual-validation.md). |
| N07 Identidad coherente de empresas y centros en contactos en común | Validada por el usuario el 17 de octubre de 2026 | [Identidad, paginación y migración local 0021](task-v21-n07-mutual-identity-validation.md). |
| N08 Ajuste de la cuadrícula responsive de Network | Validada por el usuario el 17 de octubre de 2026 | [Columnas, separación, radios y revisión móvil](task-v21-n08-network-responsive-validation.md). |
| N09 Ajuste de la composición y del estado activo de los filtros de Network | Validada por el usuario el 17 de octubre de 2026 | [Modal, estado persistente y revisión local](task-v21-n09-network-filter-design-validation.md). |
| N10 Ajuste del ancho de Message en las tarjetas de Network | Validada por el usuario el 17 de octubre de 2026 | [Anchura completa, navegación y revisión responsive](task-v21-n10-network-message-width-validation.md). |
| N11 Revisión final de Network y People | Validada por el usuario el 17 de octubre de 2026 | [Resultado conjunto, evidencias y límites de publicación](task-v21-n11-network-people-final-review.md). |
| Events a Settings | Planificada | Continuar unidad a unidad tras la validación del usuario. Events se detalla a continuación. |

Unidad actual: **J04 — Gestión de Jobs y permisos de candidatura**, implementada/revisada en local. Continúa **J05 — Requisitos técnicos y continuidad de Jobs** según la autorización de avanzar sin validar entre tareas. [Registro de tareas y tiempos](v21-continuous-work-report.md). E14 y las nuevas entregas conservan aceptación del usuario pendiente; E05/N02/N05 mantienen su estado histórico. Sin deploy.


## Perfil — unidades de ejecución

Cada unidad tiene su propia revisión y cierre. La barra v21 About · People · Jobs · Events · Courses se completa en P04 cuando dispone de datos y permisos; no se añade Activity como pestaña.

### V21 P01 Cabecera y About de Perfil

Estado: implementada; revisión local completada. Evidencia y límites en [Validación de P01](task-v21-p01-profile-header-about-validation.md). Primera unidad de Perfil tras el cierre local H08; persistencia remota por roles pendiente.

- Comparar las tres vistas públicas actuales y su edición con v21: identidad, portada/avatar/logo, ubicación, resumen, acciones y espaciado de About. Partir de `public-profile-layout` para mantener coherencia entre profesional, empresa y centro.
- Aplicar los cambios visuales de cabecera y About sobre los campos persistidos existentes; respetar los vacíos y las imágenes alternativas. Conservar rutas de edición, importación de LinkedIn, conexión y mensajes con los permisos actuales.
- Separar vista propia y ajena con identidad del servidor. Edición solo para el propietario; Message sigue exigiendo conexión aceptada. No exponer candidaturas, cursos personales o actividad privada.
- Revisar escritorio/móvil, nombres largos, bio larga, portada ausente y cambios desde edición a vista pública. Documentar la prueba de guardado existente con datos aislados y el seguimiento de persistencia real que corresponda.
- Cierre: cabecera y About coherentes entre los tres roles, controles autorizados, sin regresiones de navegación; lint/build y capturas. No modificar catálogos, modelo de negocio ni pestañas personales en esta unidad.

### V21 P02 Roles, competencias y estado profesional

Estado: implementada; revisión local completada. Migración 0017 y activación remota pendientes. Evidencia, compatibilidad y pruebas SQL en [Validación de P02](task-v21-p02-professional-roles-skills-validation.md).

- Comparar roles, procesos, materiales, posiciones, inspección y certificaciones del prototipo con columnas, validadores y formularios reales.
- Definir un catálogo compartido con Network/Jobs/Academy y las migraciones necesarias antes de guardar campos nuevos. Mantener valores ya guardados que no encajen en el catálogo propuesto.
- Revisar el estado profesional, edición y chips persistidos. Diferenciar certificación declarada y verificación.
- Cierre: guardado y recarga, validación de valores y consulta coherente en consumidores; migraciones y permisos probados cuando sean necesarios.

### V21 P03 Empresa y centro: situación y tipos de negocio

Estado: implementada y revisada localmente. Empresa y centro comparten catálogo de tres tipos múltiples y No status/Hiring, separados de sector/tamaño/formación. Migración 0018 y configuración de activación independientes de P02; pendientes en Supabase. [Evidencia y activación](task-v21-p03-organisation-status-business-types-validation.md).

- Concretar qué campos corresponden a empresa y cuáles a centro. El prototipo permite tipos de negocio múltiples; el formulario actual de empresa conserva sector y tamaño. No convertir un campo en otro sin migración definida.
- Guardar selección múltiple y mostrar chips junto a la situación cuando exista respaldo de datos. Preservar identificación de la entidad y autorización por propietario.
- Cierre: crear/editar/recargar con varios tipos, valores antiguos y vacíos; empresa y centro no intercambian sus datos ni permisos.

### V21 P04 Pestañas del perfil propio

Estado: implementada y revisada localmente. El usuario eligió **contenido creado + guardados/intereses** para organizaciones: empresa tiene sus ofertas; centro tiene sus cursos/eventos; la actividad personal queda en secciones separadas. No se añade un modelo de inscripción o matrícula. Fuentes existentes, permisos y evidencias en [Validación de P04](task-v21-p04-own-profile-tabs-validation.md). P05 comprueba lectura real profesional; sesiones Supabase de empresa/centro pendientes.

- Incorporar navegación About, People, Jobs, Events y Courses con estado recuperable y comportamiento móvil.
- People obtiene conexiones aceptadas; contactos en común no sirven como criterio de pertenencia. Message abre el sistema existente y respeta sus permisos.
- Jobs del profesional muestra candidaturas/guardados propios; empresa y centro necesitan una decisión explícita sobre elementos personales y de gestión. Events y Courses reutilizan las fuentes autorizadas existentes, diferenciando interés e inscripción/matrícula.
- Retirar las estadísticas del perfil propio cuando las pestañas estén implementadas; mantener únicamente métricas verificadas en perfiles ajenos. Conservar accesos del menú hasta que tengan sustituto funcional.
- Cierre: datos reales, vacíos/errores, selección de pestaña tras navegación y consultas privadas inaccesibles a visitante u otro usuario. Dividir en subunidades si una fuente requiere modelo o permisos nuevos.

### V21 P05 Cierre de Perfil

Estado: revisión integrada local completada; lectura real profesional comprobada. Guardados remotos por roles, migraciones y activaciones pendientes. Evidencias y límites en [Validación de P05](task-v21-p05-profile-integrated-validation.md).

- Revisar propietario, conexión aceptada, usuario sin conexión y visitante para los tres tipos de perfil.
- Comprobar privacidad de pestañas propias, persistencia de edición, catálogos compartidos y continuidad con Home/Network.
- Registrar pruebas locales y cuentas reales por separado, migraciones, incidencias resueltas y límites. Ejecutar lint/build antes de avanzar a Network y People.

## Network y People — unidades de ejecución

N01 quedó validada por el usuario; N02 está implementada localmente y pendiente de su validación; N03 y N04 están validadas por el usuario; N05 tiene la revisión integrada local completada y espera validación del usuario. El usuario autorizó avanzar con N03 y aplazar el deploy, sin dar por cerrada la validación formal de N02. Se ejecutan una a una, con revisión del usuario entre unidades. Reutilizar el directorio, las conexiones y los mensajes existentes. El prototipo aporta composición, filtros y tarjetas, pero no prueba permisos ni ofrece una fuente de conexiones en común.

### V21 N01 Composición y tarjetas de Network

Estado: implementada, revisada localmente y validada por el usuario el 17 de octubre de 2026. [Evidencias y límites](task-v21-n01-network-composition-cards-validation.md). El usuario autorizó iniciar N02.

- Comparar sidebar, buscador, tipos All/Professional/Company/School, resumen de invitaciones y tarjetas con v21. Adaptar el diseño sobre las consultas y paginación existentes.
- Conservar búsqueda, selección de tipo, filtros actuales y estado en URL. Enlazar al perfil/entidad correcto y mantener el propietario fuera del directorio autenticado.
- Mostrar portada/avatar alternativos, identidad y etiquetas respaldadas por datos. No inventar cifras de conexiones en común; su fuente se completa en N03. Respetar las configuraciones de P02/P03 antes de solicitar campos nuevos.
- Cierre: escritorio/móvil, textos largos, imágenes ausentes, vacíos/errores, navegación a los tres tipos de perfil e invitaciones. Las acciones conservan su autorización vigente.

### V21 N02 Filtros técnicos y recuperación

Estado: implementada y revisada localmente el 17 de octubre de 2026; pendiente de validación del usuario. [Evidencias, correspondencia con Perfil y activación](task-v21-n02-network-technical-filters-validation.md). No añade migración; respeta la configuración de P02. El usuario autorizó continuar con N03 en local y aplazar el deploy; no consta la confirmación formal de N02.

- Incorporar los grupos v21: rol, tipo de soldador, posiciones, materiales, métodos de inspección y procesos. Reutilizar los IDs/catálogos de P02 y conservar valores personalizados y filtros actuales.
- Separar rol profesional de posición de soldadura, competencia declarada de certificación y estado laboral de tipo de cuenta. Definir la correspondencia de cada grupo con datos persistidos antes de consultarlo.
- Aplicar OR entre valores del mismo grupo y AND entre grupos; documentar la combinación con búsqueda y tipo. Persistir selección en URL, reiniciar paginación al cambiarla y ofrecer borrado y contador de filtros activos.
- Habilitar consultas nuevas solo con migración/configuración disponible. Cierre: combinación de grupos, valores antiguos, URLs inválidas, recarga/retroceso, resultados vacíos y permisos públicos/autenticados.

### V21 N03 Invitaciones, conexiones y contactos en común

Estado: implementada y validada por el usuario el 17 de octubre de 2026. El usuario autorizó N04 en local. [Validación, permisos y vista aislada](task-v21-n03-network-connections-validation.md). Añade la migración local 0019 y la configuración privada independiente `WELDOO_NETWORK_MUTUALS_V21_ENABLED`, desactivada por defecto. No se ha aplicado SQL remoto ni publicado.

- Revisar los estados existentes: sin conexión, solicitud enviada/recibida, aceptada, rechazada/cancelada. Mantener identidad de servidor y RLS; las acciones recuperan estado tras éxito y conservan una salida clara ante error.
- Resolver el resumen de invitaciones con datos reales y enlazar su gestión existente. No permitir conexión propia ni acciones de participantes ajenos.
- Definir una fuente autorizada de contactos en común. Las políticas actuales de participante no permiten leer libremente el grafo de otros usuarios: cualquier agregación nueva debe exponer solo el dato necesario, con permisos y pruebas propios.
- Cierre: solicitudes y transiciones entre dos cuentas, recarga, contadores y errores. Mantener «sin dato» cuando no exista fuente; no mostrar números del prototipo como reales.

### V21 N04 Continuidad con People y Message

Estado: validada por el usuario el 17 de octubre de 2026; N05 autorizada en local. [Validación, permisos y recorrido local](task-v21-n04-people-message-validation.md). Prepara la migración 0020 sin aplicarla a Supabase.

- Verificar que una conexión aceptada aparece en People y que una retirada deja de aparecer tras actualizar. No incluir solicitudes pendientes ni perfiles inactivos.
- Mantener las URLs de entidad para abrir perfiles y el ID de cuenta para mensajes. Reutilizar la conversación existente y sus controles de acceso.
- Comprobar destinatarios autorizados, estados obsoletos, errores y continuidad entre Network, People, perfil y mensajes. No crear un segundo inbox ni ampliar permisos de envío por un cambio visual.
- Cierre: navegación para los tres roles y transición entre dos usuarios en un entorno de prueba autorizado; separar los resultados aislados de los reales.

### V21 N05 Cierre integrado de Network y People

Estado: revisión integrada local completada; pendiente de validación del usuario. [Pruebas, evidencias y límites](task-v21-n05-network-people-integrated-validation.md). Sin deploy ni SQL remoto. N02 conserva su validación formal pendiente.

- Revisar los tres roles y visitante, conexiones propias/ajenas, búsqueda/filtros/paginación y recorridos con Home/Perfil/Message.
- Comprobar persistencia, políticas y migraciones nuevas si N02/N03 las requieren. Registrar qué se ha validado con cuentas reales y qué depende de activación.
- Cierre: lint/build, evidencias escritorio/móvil, límites documentados y retirada de rutas/datos temporales. Detallar Events como siguiente área sin dar por resueltas las decisiones de creación e inscripción.


### V21 N06 Ajuste visual de People al prototipo v21

Estado: validada por el usuario el 17 de octubre de 2026; N07 autorizada en local. Unidad añadida tras la [revisión de diseño y changelog](review-v21-network-people-design.md), no título literal del documento original. [Resultado y validación N06](task-v21-n06-people-visual-validation.md).

- Sustituir la composición compacta por tarjetas con portada, avatar de 80 px, contenido centrado y Message de anchura completa, con la cuadrícula responsive del prototipo.
- Conservar propietarios, conexiones aceptadas activas, enlaces de entidad, paginación, apertura de mensajes sin envío y retirada confirmada.
- Revisar tres roles, visitante, textos largos, imágenes ausentes/fallidas, escritorio/móvil, lint y build. Esperar validación del usuario antes de abordar la identidad en contactos en común y los demás ajustes de Network.


### V21 N07 Identidad coherente de empresas y centros en contactos en común

Estado: validada por el usuario el 17 de octubre de 2026. Código añadido tras la revisión, no título literal del changelog. [Validación N07](task-v21-n07-mutual-identity-validation.md).

- Unificar nombre, imagen y enlace de los miembros empresa/centro con People y Message, conservando el ID de cuenta para relaciones y mensajes.
- Resolver identidad antes de ordenar/paginar; mantener alternativa de cuenta sin enlace arbitrario si falta la entidad o es ambigua.
- Conservar permisos, límites y recuentos; probar logos nulos, entidades ausentes/duplicadas, tres roles y visitante. La migración 0021 está preparada y probada localmente, pendiente en Supabase.
- Validada N07; el usuario autoriza continuar con N08 en local. La migración remota sigue pendiente.


### V21 N08 Ajuste de la cuadrícula responsive de Network

Estado: validada por el usuario el 17 de octubre de 2026. Unidad derivada de la revisión visual, no título literal del changelog. [Validación N08](task-v21-n08-network-responsive-validation.md).

- Dos columnas hasta 960 px; cuatro a partir de 961 px. Separación y radio de 8 px hasta 600 px, y 16 px desde 601 px. Margen lateral móvil de 8 px.
- Mantener contenido, acciones, identidad, búsqueda, filtros y paginación. No requiere migración ni modifica la activación de N03/N07.
- Comprobar nueve anchuras entre 320 y 1280 px, nombres largos, empresas/centros y controles de invitación. Lint, tipos, build y regresión del directorio correctos.
- Validada N08; el usuario autoriza continuar con N09 en local. El ancho completo de Message y los cambios de menú permanecen separados.


### V21 N09 Ajuste de la composición y del estado activo de los filtros de Network

Estado: validada por el usuario el 17 de octubre de 2026. Unidad derivada de la revisión visual, no título literal del changelog. [Validación N09](task-v21-n09-network-filter-design-validation.md).

- Modal de hasta 680 px y 85dvh, grupos desplegados, contadores por categoría y opciones en tres columnas desde 600 px; dos entre 380–599 px y una por debajo.
- Mantener índigo el botón mientras existan filtros aplicados; conservar contador, chips y retorno al estado neutro al retirar el último filtro.
- Conservar OR/AND, URL, búsqueda/tipo, borrador con Apply/Cancel, campos anteriores, valores personalizados y grupos desactivados por configuración. No aplicar en vivo como la demo.
- Revisión visual, teclado, móvil pequeño, regresiones de filtros/directorio y PostgreSQL, lint, tipos y build correctos. No requiere migración ni modifica activaciones remotas.
- Validada N09; el usuario autoriza N10 en local para ajustar el ancho de Message. Menú y Events siguen separados.


### V21 N10 Ajuste del ancho de Message en las tarjetas de Network

Estado: validada por el usuario el 17 de octubre de 2026. Unidad derivada de la revisión visual, no título literal del changelog. [Validación N10](task-v21-n10-network-message-width-validation.md).

- Usar la opción existente de anchura completa para Message en las tarjetas conectadas de Network. Mantener su altura mínima de 44 px, identidad, destinatario y acceso al historial.
- Conservar la presentación compacta en cabeceras; People ya usa anchura completa desde N06. No cambiar datos, permisos ni consultas.
- Comprobar cinco anchuras entre 320 y 1280 px, profesional/empresa/centro, nombres largos y apertura del historial existente sin envío. Regresión del directorio, lint, tipos y build correctos.
- Validada N10; el usuario autoriza la revisión final N11 en local. N02/N05 conservan su confirmación formal pendiente. Menú y Events siguen separados.


### V21 N11 Revisión final de Network y People

Estado: validada por el usuario el 17 de octubre de 2026. Unidad añadida para revisar el conjunto N01–N10, no título literal del changelog. [Revisión final N11](task-v21-n11-network-people-final-review.md).

- Revisar juntos People, identidad de organizaciones, cuadrícula responsive, filtros y Message con las correcciones N06–N10 validadas.
- Repetir regresiones SQL/API y de páginas: tres roles, visitante, filtros, paginación, retirada, reconexión, historial y permisos. Comprobar navegador a 320–1280 px.
- No se detectan incidencias nuevas dentro del alcance local; no se necesita modificar código de producto ni migraciones. Lint, tipos y build correctos.
- N11 y B03 validadas por el usuario; E01 autorizada en local. N02/N05 mantienen sus estados históricos. Migraciones/activaciones y validación del entorno de destino siguen separadas; no equivale a autorización de deploy.
- Seguimiento: B03 fue completada y validada; E01 se ejecuta en local tras esa validación. E01 fue validada y E02 autorizada en local.


## Events — propuesta de unidades de ejecución

Estas unidades desarrollan el área ya prevista en este plan; los códigos E01–E05 son una propuesta de ejecución, no títulos literales del changelog. Se ejecutan una a una con validación del usuario. Tras validar N11 y B03, el usuario autorizó E01 en local. N02/N05 mantienen su registro histórico de confirmación formal.

### V21 E01 Composición y tarjetas de Events

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E01](task-v21-e01-events-composition-validation.md).

- Comparar el listado v21 con `/events` y adaptar cabecera, tarjetas, identidad del organizador, fecha/ubicación, imágenes alternativas y navegación al detalle.
- Conservar las consultas y acciones autorizadas existentes. No mostrar cifras de asistentes, plazas ni inscripción confirmada sin fuente persistida.
- Revisar escritorio/móvil, los tres roles y visitante, ausencia de imagen, textos largos, carga, vacío y error recuperable. Cerrar antes de ampliar filtros.

### V21 E02 Filtros y calendario de Events

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E02](task-v21-e02-events-filters-calendar-validation.md). Migración 0022 preparada y probada solo en PostgreSQL temporal; `WELDOO_EVENTS_DISCOVERY_V21_ENABLED` permanece desactivada en el entorno principal.

- Mapear tipo, fecha, país, ciudad e idioma a campos persistidos. Separar datos disponibles de campos que necesiten una migración.
- Definir zona horaria y límites de fecha; conservar selección en URL, recarga, retroceso y paginación. El calendario usa los mismos resultados autorizados que la lista.
- Revisar combinaciones, fechas límite y resultados vacíos; no deducir país/ciudad de texto libre como si fueran datos normalizados.

### V21 E03 Detalle, guardados e interés

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E03](task-v21-e03-event-detail-actions-validation.md).

Hallazgos de E01 corregidos en esta entrega: el detalle anterior deriva asistentes/plazas del 68 % de capacidad, añade agenda/ponente alternativos, muestra Free sin precio y etiqueta el interés como Registered. E03 elimina esos datos derivados, utiliza agenda/precio/capacidad reales y diferencia expresamente interés de inscripción. Guardar y retirar guardado/interés persiste por cuenta, con errores recuperables y retorno seguro a Events. E01 solo certificaba el formato de fecha y los enlaces.

- Adaptar detalle y enlaces al organizador; mantener guardado e interés según el modelo existente y reflejarlos después de recargar.
- Diferenciar explícitamente interés de inscripción. No añadir confirmación de plaza, asistentes ni cobros sin una decisión y modelo propios.
- Probar sesiones, propietario, acceso ajeno, visitante, estados obsoletos y recuperación de errores.

### V21 E04 Gestión y permisos de creación

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E04](task-v21-e04-event-management-validation.md). Se mantiene la creación en centros activos con onboarding y entidad propios; no se amplían roles. Migración 0023 preparada y probada únicamente en PostgreSQL temporal.

- Mantener inicialmente la gestión de centros de formación vigente. Antes de ampliar creación a profesionales o empresas, resolver quién puede crear y publicar y cómo se identifica al organizador.
- Si se amplían roles o se incorpora inscripción, preparar una unidad específica de datos, políticas, validación y migraciones antes de habilitarla.
- Comprobar creación/edición propias y acceso ajeno en un entorno de prueba autorizado; nunca convertir contenido del prototipo en datos compartidos.

### V21 E05 Continuidad con la pestaña Events y cierre integrado

Estado: implementada y revisada en local; pendiente de validación del usuario. [Validación E05](task-v21-e05-events-integrated-validation.md). Eventos propios con fechas/modalidad coherentes, acciones de retirada, retorno a la misma pestaña/página y editor concreto del centro; revisión conjunta de tres roles y visitante. Sin migración nueva ni deploy.

- Profesional: intereses y guardados propios. Centro: eventos creados más intereses/guardados personales, como se acordó en P04. Empresa: mantener los personales; añadir creados solo si E04 autoriza ese rol.
- Conservar el acceso privado y el enlace de gestión existente, sin duplicar el encabezado de Perfil.
- Revisar Home/Network/Perfil/Events, tres roles y visitante; lint/build, evidencias y separación entre validación local y activación remota. El paso a Jobs queda supeditado al seguimiento de fidelidad E06 y siguientes.

### V21 E06 Ajuste visual de My Events al prototipo v21

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E06](task-v21-e06-my-events-visual-validation.md). Filas compactas, Created → Saved → Interested, títulos y metadatos, acciones accesibles a la derecha y totales reales sujetos a RLS. Mantiene permisos, retirada confirmada, paginación y retornos E05. Sin migración nueva ni deploy.

### V21 E07 Composición y comportamiento de los filtros de Events

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E07](task-v21-e07-events-filter-design-validation.md). Barra agrupada, paneles y marcas de selección, aplicación inmediata, búsqueda aplazada, selector de vista por iconos y recuperación de URL/foco. Location pasa a City; se conservan consultas y permisos E02–E06. Sin migración nueva ni deploy.

### V21 E08 Ajustes visuales del detalle de Events

Estado: validada por el usuario el 17 de octubre de 2026. [Validación E08](task-v21-e08-event-detail-visual-validation.md). Tarjeta de 1128 px, hero 21:7 adaptable al texto, superposición, insignia, identidad visual y jerarquía de secciones y panel. Una columna hasta 860 px, sin recortes de títulos/metadatos. Se conservan acciones y retornos E03/E05. Sin migración nueva ni deploy.

### V21 E09 Formulario específico de creación de eventos

Estado: validada por el usuario el 18 de octubre de 2026. [Validación E09](task-v21-e09-event-creation-form-validation.md). Pantalla propia, modalidades, campos persistidos, fechas UTC, etiquetas y agenda, borrador/publicación, errores y recibo con gestión del elemento exacto. Permisos de centro y organizador fijados en servidor; reintentos idempotentes. El editor existente mantiene la gestión posterior. Sin migración nueva ni deploy.

### V21 E10 Portada de Events en creación, tarjetas y detalle

Estado: validada por el usuario el 18 de octubre de 2026. [Validación E10](task-v21-e10-event-cover-validation.md). Carga opcional de imagen real, sustitución y retirada confirmada; persistencia en borrador/publicación y gestor; portada en tarjetas y hero con alternativa ilustrada. Validación de bytes, límites y normalización WebP en servidor; Storage privado, RLS de centro/propietario y lectura pública solo para portadas vinculadas a publicados. Migración 0024 preparada y flag separado apagado en el entorno principal; sin deploy ni migración remota.

### V21 E11 Público objetivo y expectativas de Events

Estado: validada por el usuario el 18 de octubre de 2026. [Validación E11](task-v21-e11-event-content-validation.md). Selección múltiple de los diez roles del catálogo, All roles como valor general y puntos opcionales de expectativas. Creación/edición, borrador/publicación, retirada y detalle con lista e insignias; validación en servidor y restricciones SQL, sin cambiar RLS ni elegibilidad para ver/guardar/interesarse. Campo pendiente incluido al guardar; clientes antiguos conservan datos omitidos. Migración 0025 y flag separado, aplicados solo a datos desechables.

### V21 E12 Agenda estructurada y ponentes de Events

Estado: validada por el usuario el 18 de octubre de 2026. [Validación E12](task-v21-e12-event-program-validation.md). Días con título/franja horaria y ponentes con nombre/cargo/empresa, añadibles, editables y retirables en creación y gestor; persistencia ordenada en borrador/publicación y detalle. Las notas de agenda anteriores permanecen visibles y editables. Límites y objetos estrictos en servidor/SQL, sin cambios de RLS ni permisos. Migración 0026 y flag separado; solo datos desechables, sin deploy.

E12 validada; E13 autorizada en local. Formulario y funciones adicionales siguen en la [revisión de fidelidad](review-v21-events-prototype-changelog.md). Los códigos E06 y siguientes son unidades nuevas de seguimiento, no títulos literales del changelog.


### V21 E13 Ubicación y dirección de Events

Estado: validada por el usuario el 18 de octubre de 2026. [Validación E13](task-v21-e13-event-location-validation.md). Dirección opcional separada del recinte/Location, ciudad y país, con previsualización lavanda y enlace Maps en creación/gestión y detalle. Guardado, retirada y cambio presencial/virtual con validación de servidor/SQL. Migración 0027 y flag separado, sin cambios de RLS, inferencia de direcciones ni despliegue.

E13 validada; E14 autorizada en local. E05 mantiene su validación pendiente.


### V21 E14 Plataforma de Events virtuales

Estado: implementada en local; pendiente de validación del usuario. [Validación E14](task-v21-e14-event-platform-validation.md). Selector opcional Zoom/Google Meet/Teams/Other persistido en creación y gestor, retirada explícita y presentación del detalle/enlace existente. Sin inferir plataformas antiguas ni verificar el proveedor de la URL. Weldoo se muestra desactivado como Coming soon; la generación real de salas requiere una integración propia. Migración 0028 y flag separado, sin cambios de RLS ni permisos; sin deploy.

E15 — Compartir Events y copiar enlace ya implementada en la continuación autónoma; aceptación de E14/E15 pendiente. Exportación de calendario, inscripción y acciones de visibilidad mantienen su alcance pendiente.

### V21 J05 Requisitos técnicos y continuidad de Jobs

Implementada en local; aceptación pendiente. [Validación J05](task-v21-j05-technical-continuity-validation.md). Grupos técnicos separados y editor exacto desde My Jobs, selección en URL/recarga y retorno seguro al perfil propio. Continúa J06 — Paginación del gestor y candidaturas de Jobs.

### V21 J06 Paginación del gestor y candidaturas de Jobs

Implementada en local; aceptación pendiente. [Validación J06](task-v21-j06-management-pagination-validation.md). Consultas acotadas, orden estable, recuperación y editor propio fuera de página. 0031 solo en PostgreSQL desechable. Continúa J07 — Campos y filtros técnicos de Jobs.

### V21 J07 Campos y filtros técnicos de Jobs

Implementada en local; aceptación pendiente. [Validación J07](task-v21-j07-technical-fields-validation.md). Roles, tipo de soldador, posiciones e inspección explícitos; filtro avanzado real y campos persistidos, sin inferencias de cualificación. 0032 y flag separado, solo local. Continúa J08 — Período salarial y filtro de Salary.

### V21 J08 Período salarial y filtro de Salary

Implementada en local; aceptación pendiente. [Validación J08](task-v21-j08-salary-validation.md). Período explícito y bandas de solapamiento anual EUR, sin inferencias ni conversiones. 0033/flag false y validación solo desechable. Continúa J09 — Revisión integrada de Jobs y pendientes.

### V21 J09 Revisión integrada de Jobs y pendientes

Implementada y revisada en local; aceptación pendiente. [Revisión J09](task-v21-j09-integrated-jobs-review.md). Composición, iconos, móvil320, retornos del tablero/perfil/gestor y regresión integrada. Diferencias de alcance y rollout documentadas. Continúa A01 — Composición y catálogo de Academy; A02 filtros/búsqueda/paginación, A03 detalle/acciones, A04 gestión, A05 Courses personal y A06 revisión integrada.

### V21 A01 Composición y catálogo de Academy

Validada por el usuario el18-10-2026. [Validación A01](task-v21-a01-academy-catalog-validation.md). Lateral real, cuadrícula3/2, tarjetas/insignias legibles, separación de Events y Type persistente. Sin nueva migración ni deploy. A02 implementada en local; validación pendiente.

### V21 A02 Filtros, búsqueda y paginación de Academy

Implementada en local; aceptación pendiente. [Validación A02](task-v21-a02-academy-discovery-validation.md). Type/Date/Level/Role/Language/Search, URL y recarga, SQLtotalreal/páginas12, roles e idioma explícitos de cursos (0034/defaultoff), compatibilidad y permisos. Pruebas SQL/API/RLS, regresiónEvents, lint/build y móvil320correctos. Sin deploy/migración remota. A03 detalle/acciones y retorno filtrado queda sin iniciar hasta validación/autorización.

### V21 A03 Detalle y acciones de Academy

Implementada en local, aceptación pendiente. [Validación A03](task-v21-a03-academy-detail-validation.md). Detalles de curso/webinar con datos reales, guardado/interés/retirada, permisos y errores recuperables, URLsseguras/Sharecanónico, retorno completo a filtros/página. Retiradas lecciones/progreso/inscripciones ficticias. SQL/API/RLS, regresionesA02/Events, lint/build y móvil320correctos. A04gestión sin iniciar; automatización PAUSED. A02 validada expresamente por el usuario al autorizarA03.

### V21 A04 Gestión de Academy

Implementada en local; aceptación pendiente. [Validación A04](task-v21-a04-academy-management-validation.md). Gestión20+1 y selecciónURL propia fuera de página; tiposCurso y retornocatálogo; idempotenciaUUID/recuperación de creación trasrespuesta perdida/recarga; guardar/publicar/arhivar/restaurar y permisos. Intereses20+1/UTC/enlacescorrectos/erroresrecuperables.0035soloíndices, SQL/API/RLS/concurrencia/render y regresionesEvents/A03, lint/build/UI320correctos. A03validada al autorizarA04. A05Coursespersonal/perfil sin iniciar; automatización PAUSED.

### V21 A05 Courses personal y perfil

Implementada en local; pendiente de validación humana. [Validación A05](task-v21-a05-academy-profile-validation.md). Filas/miniaturas por formato, Created/Saved/Interested por rol, totalesSQL/páginas20+1 y recuperación, retirada por APIs con confirmación/identidad, retorno seguro al perfil desde detalle/gestor/intereses. SQL/API/RLS/render y regresionesperfil/Events/A03/A04, lint/build/TypeScript y UI320 correctos. A04 validada al autorizarA05; A06 no iniciada.

### V21 A06 Revisión integrada de Academy y pendientes

Revisión local completada; pendiente de validación del usuario. [Validación A06](task-v21-a06-academy-integrated-validation.md) y [comparación completa](review-v21-academy-prototype-changelog.md). Corregidos presencial con enlace auxiliar, permiso visual Create y recuperación del gestor con contexto. Ciclo integradoSQL/API/RLS, regresionesA01–A05/Events/perfil, lint/build y UI320/961 correctos. Preflight0034 de solo lectura y guía de rollout; sin nueva migración/deploy. A05 aceptada al autorizarA06. Ampliaciones de contenido/matrícula/aprendizaje siguen separadas. Esperar validación antes de cualquier siguiente tarea.

### Propuesta M01 — Ajuste visual y revisión integrada de My Activity

Nueva unidad de continuación de B03, que ya implementó Posts, Comments, Reactions y Saved. Contrastar composición/anchura/laterales, tarjetas y contexto de acciones con buildMyActivity y changelog; conservar fuentes reales, paginación, filtros/recarga, privacidad, errores y acciones del feed. Comprobar navegación entre menú, actividad y pestañas propias Jobs/Events/Courses para los tres roles, móvil y teclado. No añadir matrícula/progreso ni mezclar datos demo con actividad persistida. Propuesta todavía no iniciada.

Después se propone S01 — Composición y navegación de Settings: pestañas URL/estado activo y diseño v21, con herramientas actuales conservadas y disponibilidad honesta. Cuenta y preferencias se separarán en entregas posteriores con persistencia y consumo efectivos. Las unidades se desarrollan y validan una a una; no activar continuación automática.

### V21 M01 Ajuste visual y revisión integrada de My Activity — entrega local

Implementada, pendiente de aceptación. [Validación M01](task-v21-m01-my-activity-validation.md). Composición225/centro/280 y responsive961, filtros indigo/fila320, identidad/contexto y resúmenes dentro de FeedPostCard, agrupación y acciones conservadas. Lateral con navegación real, sin sugerencias demo; enlaces al perfil propio por rol. Recuperación a primera página. SQL/RLS/render,120casosPerfil/regresiónAcademy, lint/build y UIacciones/paginación/error/responsive correctos. S01 — Composición y navegación de Settings queda sin iniciar hasta validación/autorización.

### V21 S01 Composición y navegación de Settings

Implementada localmente; pendiente de aceptación. [Validación S01](task-v21-s01-settings-shell-validation.md). Cinco apartados con URL/activo/recarga y recuperación, diseño900/220/20 y responsive760; comprobación de sesión propia antes de datos/herramientas. Account conserva identidad, perfil/importación, MyActivity/Jobs y gestiónempresa, Reset/Delete de prueba; otras secciones Comingsoon sin preferencias/planes ficticios. Render3roles×5paneles/guardas, regresionesM01/120Perfil, lint/build/UIcorrectos. Sin APIs/migraciones/deploy nuevos. M01 aceptada al autorizarS01; S02 — Configuración de cuenta queda sin iniciar hasta validación/autorización.
