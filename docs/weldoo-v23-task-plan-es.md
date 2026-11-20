# Weldoo v23 — Tareas pequeñas y entregas por pantalla

Fecha: 23 de octubre de 2026. Estado: implementación iniciada por autorización del usuario. Los estados y tiempos de V23 se registran en [el registro de ejecución](v23-execution-log.md), independientemente de V21.

Actualización 24/10: migraciones 0036–0047 y once activaciones v23 publicadas. Los estados históricos que mencionan activación pendiente se actualizan con el [registro de activación](v23-production-activation-2026-10-24.json); la aceptación funcional se mantiene separada. Autorizado continuar desde J01 tras el despliegue.

Actualització30/10: R7 activa; comparació Torch46 i validació per tres perfils documentades. Vídeo H05 ara implementat/validat localment, sense desplegar. El [pla reconciliat](../../output/planning/weldoo-torch-plan.html) i [pendents vigents](v23-pending-items.md) prevalen sobre els estats històrics de les files següents.

## Criterio de referencia

El objetivo solicitado es igualar las pantallas y funcionalidades visibles del HTML v23. Se usa el prototipo original revisado en navegador como referencia; el changelog y el código no expuesto en pantalla sirven de apoyo. Se incorpora también la funcionalidad heredada aún ausente en la app.

- Formato de todas las tareas: **V23 ÁREA01 — Título**. Los identificadores son nuevos e independientes de los V21.
- Cada tarea cubre un cambio acotado; una tarea ya implementada se revisa y reutiliza, sin rehacerla.
- No se añaden botones, menús, filtros, pestañas, pantallas ni acciones que no aparezcan en el prototipo. Tampoco se traslada un control adicional de la app por defecto.
- La navegación móvil conserva Home, Network, Events, Jobs y Academy. Messages sigue en cabecera.
- Activity pasa al perfil y desaparece My Activity del menú final. Una ruta interna compatible no añade un acceso visible.
- No se añade Products al perfil, carrito, checkout, instalación PWA, push, favoritos de productos ni otras funciones deducidas del dominio.
- Los fallos de código, recortes y avisos de éxito sin resultado no son requisitos a copiar. Una función simulada solo se cierra cuando produce el resultado real especificado.
- Las reglas que no están definidas por el prototipo se documentan antes de implementar su efecto. Esto no autoriza a diseñar un flujo nuevo.

## Primera tarea

**V23 L01 — Composición y navegación de Sign in y Create account**

Alcance: disposición de las dos tarjetas, ancho, pestañas, jerarquía y navegación entre Sign in y Create account en escritorio y móvil. Se aprovechan los formularios existentes. Campos y retirada de Demo access se cierran en L02/L03; proveedores y alta se cierran en L04-L06. No se añade una acción nueva a los controles sociales.

Primera pantalla entregable al cliente: Acceso y registro, tras L08. Completar L01 permite revisar composición, pero no anunciar todavía el acceso completo.

## Cómo cerrar y comunicar una pantalla

Todos los cierres exigen comparar la pantalla con el HTML v23 en escritorio y móvil, recorrer sus controles por rol, comprobar los datos y el resultado persistido cuando proceda, y guardar evidencia. Se verifica que no haya acciones extra ni controles visibles sin comportamiento acordado. La navegación de retorno, recarga y enlaces existentes debe funcionar sin añadir botones nuevos.

Un cierre de pantalla sirve para avisar al cliente de que esa pantalla está lista para revisión. La aceptación del cliente se registra aparte. No se anuncia como completa una pantalla con controles pendientes de definición ni una función disponible solo en una demo local. El estado de publicación también se registra por separado.

Las tareas marcadas con **†** tienen un control o resultado en la referencia cuyo comportamiento de producto o integración no está completamente definido. Se puede avanzar en su composición; su efecto funcional y el cierre dependiente esperan esa definición.

## Listado de tareas

### Acceso y registro

Tarjetas Sign in / Create account, sus campos y pestañas, Google, LinkedIn, el control Apple mostrado en móvil, enlace Forgot password y selección del tipo de perfil/roles. Se reutiliza la autenticación real existente.

- V23 L01 — Composición y navegación de Sign in y Create account — **completada en local** ([validación](task-v23-l01-auth-composition-validation.md))
- V23 L02 — Campos, validación y retirada de Demo access de Sign in — **completada en local** ([validación](task-v23-l02-sign-in-validation.md))
- V23 L03 — Campos y selección de intereses de Create account — **completada en local** ([validación](task-v23-l03-sign-up-fields-validation.md))
- V23 L04 — Accesos Google, LinkedIn y Forgot password — **implementación local; aceptación externa pendiente** ([validación](task-v23-l04-oauth-recovery-validation.md))
- V23 L05 — Control Continue with Apple del acceso móvil † — **pendiente por dependencia** ([detalle](task-v23-l05-apple-dependency.md))
- V23 L06 — Selección del tipo de perfil y roles del registro — **pendiente por dependencias** ([detalle](task-v23-l06-onboarding-dependencies.md))
- V23 L07 — Adaptación móvil de acceso y registro — **Sign in/Create account completados en local; L05/L06 pendientes** ([validación](task-v23-l07-mobile-auth-validation.md))
- V23 L08 — Validación completa de las pantallas de acceso y registro — **revisión realizada; cierre pendiente** ([detalle](task-v23-l08-auth-integrated-review.md))

### Cabecera y navegación

Escritorio: Home, Network, Events, Jobs, Academy y Marketplace. Barra móvil: Home, Network, Events, Jobs y Academy; Messages en cabecera. Menú: My profile, Marketplace donde corresponda al drawer, Settings y Log out. Activity se integra en el perfil. No se añaden destinos ni botones.

- V23 B01 — Cabecera y navegación de escritorio — **base revisada; Marketplace pendiente de MK01** ([detalle](task-v23-b01-desktop-navigation-validation.md))
- V23 B02 — Barra de navegación inferior móvil — **completada en local** ([validación](task-v23-b02-mobile-navigation-validation.md))
- V23 B03 — Menú de perfil y cierre de sesión — **completada en local** ([validación](task-v23-b03-profile-menu-validation.md))
- V23 B04 — Drawer móvil y accesos a perfil, Marketplace y Settings — **base verificada; Marketplace pendiente de MK01** ([detalle](task-v23-b04-mobile-drawer-validation.md))
- V23 B05 — Contadores de mensajes y notificaciones de la cabecera — **completada en local** ([validación](task-v23-b05-header-counts-validation.md))
- V23 B06 — Validación de cabecera, menús y navegación por rol — **revisión realizada; cierre pendiente** ([detalle](task-v23-b06-shell-integrated-review.md))

### Home y feed

Se mantienen exactamente los controles visibles en v23. La barra de tarjetas contiene Like, Comment, Repost y Share; Share contiene Copy link y Send to contact. Guardados de Activity no justifican inventar otro botón en el feed. Los controles de edición y borrado de comentarios sí aparecen en su menú. El trabajo local de compartir y fotos se verifica y aprovecha.

- V23 H01 — Composición de Home y tarjeta de perfil — **completada en local** ([validación](task-v23-h01-home-composition-validation.md))
- V23 H02 — Estado Open to work y Hiring en la tarjeta de perfil — **lectura/presentación disponibles; Hiring pendiente** ([detalle](task-v23-h02-home-status-validation.md))
- V23 H03 — Editor de publicaciones de texto — **completada en local** ([validación](task-v23-h03-text-composer-validation.md))
- V23 H04 — Selección de fotografías, carrusel y publicación sin texto — **completada en local** ([validación](task-v23-h04-photo-composer-validation.md))
- V23 H05 — Selección y publicación de vídeo — **implementado y validado localmente; migración0071/activación remota pendientes** ([detalle](task-v23-h05-video-persistence.md))
- V23 H06 — Tarjetas del feed y acciones Like, Comment, Repost y Share — **completada en local** ([validación](task-v23-h06-feed-actions-validation.md))
- V23 H07 — Comentarios, despliegue, edición y eliminación de comentarios propios — **completada en local** ([validación](task-v23-h07-comments-validation.md))
- V23 H08 — Repost con comentario opcional y publicación original — **interfaz revisada; pendiente de migración 0036** ([detalle](task-v23-h08-repost-dependency.md))
- V23 H09 — Share y copia del enlace de una publicación — **parcial; incidencia de portapapeles** ([detalle](task-v23-h09-share-copy-validation.md))
- V23 H10 — Envío de publicaciones a contactos — **completada en local** ([validación](task-v23-h10-send-contact-validation.md))
- V23 H11 — Invitación de miembros desde Home — **pendiente de mecanismo de invitación por correo; auditada** ([detalle](task-v23-h11-invite-dependency.md))
- V23 H12 — Carga progresiva y final del feed — **completada en local** ([validación](task-v23-h12-feed-loading-validation.md))
- V23 H13 — Botón flotante y editor de publicaciones a pantalla completa en móvil — **completada en local** ([validación](task-v23-h13-mobile-composer-validation.md))
- V23 H14 — Conservación del texto al cambiar entre texto, foto y vídeo — **completada en local** ([validación](task-v23-h14-carried-draft-validation.md))
- V23 H15 — Presentación móvil de tarjetas, comentarios y menús — **completada en local** ([validación](task-v23-h15-mobile-cards-validation.md))
- V23 H16 — Validación completa de Home y feed — **revisión integrada realizada; cierre pendiente** ([detalle](task-v23-h16-home-integrated-review.md))

### Perfil: About y cabecera

Perfil propio y ajeno, profesional/empresa/School; identidad, medios, About, competencias y certificaciones declaradas, historial, estado, conexiones, recomendaciones y bloques de métricas/completitud que realmente aparecen. No se añade la pestaña Products: su función existe en el código, pero no su acceso en la interfaz inspeccionada.

- V23 P01 — Cabecera del perfil propio y del perfil visitado — **base revisada; editor de cabecera pendiente** ([detalle](task-v23-p01-header-validation.md))
- V23 P02 — Edición de fotografía y vista previa del avatar — **implementada en local; activación pendiente** ([validación](task-v23-p02-photo-validation.md))
- V23 P03 — Edición, posición y retirada de la portada — **implementada en local; activación pendiente** ([validación](task-v23-p03-cover-validation.md))
- V23 P04 — Edición y presentación de About — **presentación/persistencia revisadas; editor pendiente de P01** ([detalle](task-v23-p04-about-validation.md))
- V23 P05 — Roles, competencias y certificaciones del perfil profesional — **interacciones corregidas; paridad y activación pendientes** ([detalle](task-v23-p05-skills-validation.md))
- V23 P06 — Datos de organización y Type of business en About — **presentación corregida; editor/campos y activación pendientes** ([detalle](task-v23-p06-organisation-validation.md))
- V23 P07 — Selector de estado actual del perfil — **implementado en local; activación pendiente** ([validación](task-v23-p07-status-validation.md))
- V23 P08 — Edición y presentación de Experience — **implementada en local; activación pendiente** ([validación](task-v23-p08-experience-validation.md))
- V23 P09 — Edición y presentación de Education & Certifications — **implementada en local; activación pendiente** ([validación](task-v23-p09-education-validation.md))
- V23 P10 — Cursos completados dentro del perfil — **implementado; cursos completados y progreso verificados T50, certificados bloqueados** ([detalle](task-v23-p10-completed-courses-dependency.md))
- V23 P11 — Conexiones, contactos en común y acciones Connect y Message — **base implementada; activación y contador propio pendientes** ([detalle](task-v23-p11-connections-validation.md))
- V23 P12 — Columna People you may know del perfil — **implementada y verificada en local** ([detalle](task-v23-p12-people-sidebar-validation.md))
- V23 P13 — Contadores de actividad y bloque Complete your profile † — **bloques implementados; analítica pendiente** ([detalle](task-v23-p13-activity-completion-validation.md))
- V23 P14 — Pestañas del perfil según propietario y tipo de cuenta — **navegación implementada y verificada en local** ([detalle](task-v23-p14-profile-tabs-validation.md))
- V23 P15 — Presentación móvil de cabecera, About y pestañas — **presentación implementada y verificada en local** ([detalle](task-v23-p15-mobile-profile-validation.md))
- V23 P16 — Validación completa de las pantallas de perfil y About — **revisión integrada terminada; cierre pendiente** ([detalle](task-v23-p16-profile-integrated-review.md))

### Perfil: Activity

Pestaña Activity dentro del perfil. Propietario: Posts, Comments, Reactions y Saved. Perfil ajeno: solo categorías públicas con contenido visible, sin Saved. Se conservan la identidad del perfil visitado y la vuelta a About; no se copian los datos de sustitución inventados de la demo.

- V23 AC01 — Composición de Activity dentro del perfil — **composición implementada y verificada en local** ([detalle](task-v23-ac01-activity-composition-validation.md))
- V23 AC02 — Publicaciones en la sección Posts — **implementada y verificada en local** ([detalle](task-v23-ac02-posts-validation.md))
- V23 AC03 — Comentarios en la sección Comments — **implementada y verificada en local** ([detalle](task-v23-ac03-comments-validation.md))
- V23 AC04 — Reacciones en la sección Reactions — **implementada en local; activación de símbolos pendiente** ([detalle](task-v23-ac04-reactions-validation.md))
- V23 AC05 — Guardados privados en la sección Saved — **lectura privada validada; acceso Save pendiente de referencia** ([detalle](task-v23-ac05-saved-validation.md))
- V23 AC06 — Activity público y menú de categorías según el usuario visitado — **implementada y verificada en local** ([detalle](task-v23-ac06-public-activity-validation.md))
- V23 AC07 — Adaptación móvil de Activity sin recorte de contenido — **implementada y verificada en local** ([detalle](task-v23-ac07-mobile-activity-validation.md))
- V23 AC08 — Validación completa de Activity propio y público — **revisión integrada terminada; cierre pendiente** ([detalle](task-v23-ac08-activity-integrated-review.md))

### Network e invitaciones

Directorio, All/Professional/Company/School, búsqueda, filtros técnicos y Type of business. Role y Type of business son excluyentes. Invitaciones recibidas/enviadas y sus acciones, modal de conexión y contactos comunes. No se conservan filtros extra de la app si no aparecen en la referencia.

- V23 N01 — Composición y tarjetas del directorio Network — **presentación implementada; empleador y activación pendientes** ([detalle](task-v23-n01-network-cards-validation.md))
- V23 N02 — Búsqueda y selección All, Professional, Company y School — **implementada y verificada en local** ([detalle](task-v23-n02-search-type-validation.md))
- V23 N03 — Filtros avanzados de roles y competencias — **implementados en local; activación estructurada pendiente** ([detalle](task-v23-n03-technical-filters-validation.md))
- V23 N04 — Filtro Type of business y exclusión con Role — **implementado en local; activación y competencias de organización pendientes** ([detalle](task-v23-n04-business-filters-validation.md))
- V23 N05 — Solicitudes de conexión y modal de Connect — **implementada y verificada en local** ([detalle](task-v23-n05-connect-validation.md))
- V23 N06 — Contactos en común desde tarjetas y perfiles — **implementados en local; activación pendiente** ([detalle](task-v23-n06-mutual-connections-validation.md))
- V23 N07 — Presentación móvil del directorio Network — **implementada y verificada en local** ([detalle](task-v23-n07-mobile-network-validation.md))
- V23 N08 — Validación completa de la pantalla Network — **revisión integrada terminada; cierre pendiente** ([detalle](task-v23-n08-network-integrated-review.md))
- V23 N09 — Resumen de invitaciones y listado de recibidas y enviadas — **listado implementado; mensaje previo a aceptar pendiente** ([detalle](task-v23-n09-invitations-validation.md))
- V23 N10 — Aceptación, rechazo y retirada de invitaciones — **implementada y verificada en local** ([detalle](task-v23-n10-invitation-actions-validation.md))
- V23 N11 — Validación completa de la pantalla de invitaciones — **revisión integrada terminada; cierre pendiente** ([detalle](task-v23-n11-invitations-integrated-review.md))

### Events

Listado y calendario; detalle con contenido/programa; Copy link, Share in feed y Send to contact; formularios presencial/virtual; gestión Created/Saved/Attending por rol. Envío de evento a contacto reproduce el resumen del prototipo; no se inventa una nueva tarjeta interactiva de evento en el chat.

- V23 E01 — Composición y tarjetas del listado de Events — **tarjetas implementadas y verificadas en local** ([detalle](task-v23-e01-event-cards-validation.md))
- V23 E02 — Búsqueda y filtros de tipo, fecha, país, ciudad e idioma — **implementados en local; activación discovery pendiente** ([detalle](task-v23-e02-events-filters-validation.md))
- V23 E03 — Vista de calendario y sincronización Google, Outlook e ICS — **calendario/exportación implementados; activación y sincronización automática pendientes** ([detalle](task-v23-e03-calendar-validation.md))
- V23 E04 — Tarjeta destacada, filas compactas y filtros inferiores en móvil — **implementada y verificada en local** ([detalle](task-v23-e04-mobile-events-validation.md))
- V23 E05 — Validación completa del listado y calendario de Events — **revisión local completada; activación y sincronización automática pendientes** ([detalle](task-v23-e05-events-integrated-review.md))
- V23 E06 — Detalle de Events y presentación de contenido, agenda y ponentes — **presentación verificada; programa, fotos, inscritos y activación pendientes** ([detalle](task-v23-e06-event-detail-validation.md))
- V23 E07 — Acciones Register now y Save event del detalle †
- V23 E08 — Share event y copia del enlace — **menú y copia implementados y verificados en local** ([detalle](task-v23-e08-event-share-menu-validation.md))
- V23 E09 — Compartir un evento en el feed con comentario opcional — **implementada y verificada en local; activación 0043 pendiente** ([detalle](task-v23-e09-event-feed-sharing-validation.md))
- V23 E10 — Enviar un evento a contactos — **implementada y verificada en local** ([detalle](task-v23-e10-event-contact-send-validation.md))
- V23 E11 — Presentación móvil del detalle de Events — **presentación verificada en navegador real** ([detalle](task-v23-e11-mobile-event-detail-validation.md))
- V23 E12 — Validación completa del detalle y las acciones de Events — **revisión integrada completada; e06/e07/e09 pendientes** ([detalle](task-v23-e12-event-detail-integrated-review.md))
- V23 E13 — Formulario de creación presencial y virtual — **formulario ajustado; roles, sala weldoo, validaciones y borradores pendientes** ([detalle](task-v23-e13-event-create-validation.md))
- V23 E14 — Portada, público objetivo, expectativas y temas del evento — **implementados y verificados en local; activaciones pendientes** ([detalle](task-v23-e14-event-content-validation.md))
- V23 E15 — Agenda con horas de inicio, fin y descripción — **implementada y verificada en local; activación 0044 pendiente** ([detalle](task-v23-e15-event-agenda-validation.md))
- V23 E16 — Ponentes, fotografías y edición de sus datos — **implementada en local; activación y selector nativo pendientes** ([detalle](task-v23-e16-event-speakers-validation.md))
- V23 E17 — Modal de edición de eventos publicados y borradores — **implementado y verificado en local; dependencias e13–e16 pendientes** ([detalle](task-v23-e17-event-edit-modal-validation.md))
- V23 E18 — Validación completa de creación y edición de Events — **revisión integrada realizada; cierre pendiente de e13–e16** ([detalle](task-v23-e18-event-create-edit-review.md))
- V23 E19 — Pestaña Events del perfil con Created, Saved y Attending — **presentación verificada; attending y creación company pendientes** ([detalle](task-v23-e19-profile-events-validation.md))
- V23 E20 — Acciones de ocultar, mostrar, eliminar y retirar guardados de Events — **implementadas y verificadas en local; activación 0046 pendiente** ([detalle](task-v23-e20-event-owner-actions-validation.md))
- V23 E21 — Validación completa de la gestión personal de Events — **revisión integrada realizada; cierre pendiente de dependencias** ([detalle](task-v23-e21-personal-events-review.md))

### Jobs

Listado, filtros y requisitos técnicos; detalle, Apply/Save y adjuntos; actividad por rol; creación y edición de ofertas de empresa. Se retiran de la presentación What we offer y Benefits, como en v23, sin destruir los datos existentes.

- V23 J01 — Composición y tarjetas del listado de Jobs — **composición implementada y comprobada en desarrollo** ([detalle](task-v23-j01-jobs-listing-validation.md))
- V23 J02 — Búsqueda, filtros y requisitos técnicos de Jobs — **implementada y verificada en desarrollo** ([detalle](task-v23-j02-jobs-filters-validation.md))
- V23 J03 — Listado móvil de ofertas y filtros inferiores — **implementada y verificada en desarrollo** ([detalle](task-v23-j03-jobs-mobile-validation.md))
- V23 J04 — Validación completa del listado de Jobs — **validada en desarrollo; pendiente revisión del cliente** ([detalle](task-v23-j04-jobs-listing-validation.md))
- V23 J05 — Detalle de Jobs y retirada visual de What we offer y Benefits — **implementada y verificada en desarrollo** ([detalle](task-v23-j05-jobs-detail-validation.md))
- V23 J06 — Acciones Apply now, confirmación y Save del detalle — **implementada y verificada en desarrollo** ([detalle](task-v23-j06-job-actions-validation.md))
- V23 J07 — Adjuntos y descargas del detalle de Jobs — **validada en desarrollo con J11; activación remota pendiente** ([detalle](task-v23-j07-job-attachments-validation.md))
- V23 J08 — Detalle móvil con barra fija de candidatura y guardado — **implementada y verificada en desarrollo** ([detalle](task-v23-j08-jobs-mobile-detail-validation.md))
- V23 J09 — Validación completa del detalle de Jobs — **validada en desarrollo; circuito de adjuntos completado en J11** ([detalle](task-v23-j09-jobs-detail-review.md))
- V23 J10 — Actividad Jobs del perfil según el tipo de cuenta — **implementada y verificada en desarrollo; School completado en J11** ([detalle](task-v23-j10-profile-jobs-validation.md))
- V23 J11 — Formulario de creación de ofertas y adjuntos — **implementada y verificada en desarrollo; activación remota pendiente** ([detalle](task-v23-j11-job-form-validation.md))
- V23 J12 — Modal de edición de ofertas publicadas y borradores — **implementada y verificada en desarrollo**
- V23 J13 — Acciones de ocultar, mostrar, eliminar y retirar ofertas guardadas — **implementada y verificada en desarrollo; activación remota pendiente**
- V23 J14 — Anuncio de la oferta en el feed al publicar un empleo — **implementada y verificada en desarrollo; activación remota pendiente**
- V23 J15 — Validación completa de My Jobs y gestión de ofertas — **validada en desarrollo; despliegue y aceptación del cliente pendientes**

### Candidaturas de empresa

Modal Applicants con Applied, Reviewed, Selected y Discarded; cambio de etapa, notas privadas y View profile. Se adapta el modelo existente a estos estados, sin añadir fases del proceso de selección.

- V23 C01 — Composición del modal Applicants y sus cuatro etapas — **implementada y verificada en desarrollo**
- V23 C02 — Cambio de etapa de las candidaturas — **implementada y verificada en desarrollo**
- V23 C03 — Notas privadas de candidatos y acceso View profile — **implementada y verificada en desarrollo**
- V23 C04 — Presentación móvil del modal Applicants — **implementada y verificada en desarrollo**
- V23 C05 — Validación completa de la pantalla de candidatos — **implementada y verificada en desarrollo**

### Academy y formación

Catálogo, cursos online/presenciales y webinars; aprendizaje, progreso y certificado; creación, builder, edición y Courses personal. La información de webinar incluye los participantes y el control de calendario que muestra el HTML. El selector de lecciones muestra Text, Video, Video + Text, Image, Image left + Text, Image right + Text y Quiz. Las empresas también muestran creación en la demo; reflejar el acceso por rol observado sin añadir roles nuevos. No se incluye checkout: no aparece.

- V23 A01 — Composición y tarjetas del catálogo Academy — **implementada en desarrollo; carga de portadas A18 e inscripción A10 pendientes**
- V23 A02 — Búsqueda y filtros de tipo, fecha, nivel, rol e idioma — **implementada y verificada en desarrollo**
- V23 A03 — Tarjetas compactas y acceso a cursos desde móvil — **implementada y verificada en desarrollo**
- V23 A04 — Validación completa del catálogo Academy — **validada en desarrollo; dependencias A10/A17/A18 documentadas**
- V23 A05 — Detalle del curso presencial y acciones Register now y Save course — **implementada y verificada en desarrollo**
- V23 A06 — Agenda, instructores y ubicación del curso presencial — **implementada y verificada en desarrollo; edición A18**
- V23 A07 — Webinar con información, cuenta atrás y acceso a la sala † — **información/calendario verificados; sala A08**
- V23 A08 — Sala del webinar y acción Leave † — **sala y navegación verificadas en local; proveedor real pendiente**
- V23 A09 — Validación completa de los detalles presencial y webinar — **validada en local; proveedor de sala real pendiente**
- V23 A10 — Reproductor de cursos y navegación por capítulos y lecciones — **implementada y verificada en desarrollo**
- V23 A11 — Contenido de lecciones de texto, vídeo e imágenes — **implementada y verificada en desarrollo**
- V23 A12 — Resolución y corrección de cuestionarios — **implementada y verificada en desarrollo**
- V23 A13 — Marcado de lecciones y actualización del progreso — **implementada y verificada en desarrollo**
- V23 A14 — Finalización del curso y descarga del certificado † — **parcial: finalización verificada; certificado pendiente de emisor/condiciones**
- V23 A15 — Presentación móvil del reproductor y del aprendizaje — **implementada y verificada en desarrollo**
- V23 A16 — Validación completa del reproductor y finalización de cursos — **validada en desarrollo; certificado A14 pendiente**
- V23 A17 — Formulario de creación Online training, Webinar e In person — **completada y verificada en A27**
- V23 A18 — Campos, portada, público objetivo y programa por modalidad de curso — **completada y verificada en A27**
- V23 A19 — Constructor de capítulos y lecciones — **completada y verificada en A27**
- V23 A20 — Bloques de texto y formato del editor — **implementada y verificada en desarrollo**
- V23 A21 — Bloques de vídeo y vídeo con texto — **implementada y verificada en desarrollo**
- V23 A22 — Bloques de imagen e imagen con texto a izquierda o derecha — **implementada y verificada en desarrollo**
- V23 A23 — Creación y edición de preguntas, opciones y respuestas de Quiz — **implementada y verificada en desarrollo**
- V23 A24 — Preview del curso y retorno al constructor — **completada y verificada en local**
- V23 A25 — Guardado de borradores y publicación del curso — **implementada y verificada en local; migración 0064 pendiente de despliegue**
- V23 A26 — Modal de edición de cursos publicados y borradores — **implementada y verificada en local**
- V23 A27 — Validación completa de creación y edición de cursos — **verificada en local; ver docs/v23-academy-authoring-validation.md**
- V23 A28 — Pestaña Courses con Created, Saved y Enrolled según el rol — **verificada con los tres roles en local**
- V23 A29 — Acciones de ocultar, mostrar, eliminar y retirar cursos guardados — **verificada en local; migración 0065 pendiente de despliegue**
- V23 A30 — Validación completa de My Courses — **verificada en local; ver docs/v23-my-courses-validation.md**

### Marketplace

Catálogo, filtros, vista de tarjetas/lista, detalle, Request Information y gestión de productos de empresa. Formulario con categorías dependientes, marca, etiquetas, descripción, hasta seis fotografías, especificaciones y PDF de hasta 10 MB por archivo. Sin carrito, checkout, favoritos ni pestaña Products añadida al perfil.

- V23 MK01 — Composición y tarjetas del catálogo Marketplace
- V23 MK02 — Categorías, subcategorías y búsqueda de productos y empresas
- V23 MK03 — Filtros técnicos de MIG/MAG y estados de otras subcategorías †
- V23 MK04 — Cambio entre vista de tarjetas y lista
- V23 MK05 — Presentación móvil del catálogo y acceso a subcategorías
- V23 MK06 — Validación completa del catálogo Marketplace
- V23 MK07 — Detalle del producto, descripción y especificaciones
- V23 MK08 — Imágenes y miniaturas de la galería del producto †
- V23 MK09 — Documentos y descargas del producto
- V23 MK10 — Request Information con destinatario y texto precargado †
- V23 MK11 — Validación completa del detalle y contacto de producto
- V23 MK12 — Formulario de producto con categoría, subcategoría, marca y etiquetas
- V23 MK13 — Selección y retirada de fotografías del producto
- V23 MK14 — Edición de especificaciones técnicas del producto
- V23 MK15 — Selección y retirada de documentos del producto
- V23 MK16 — Guardado de borrador y publicación del producto
- V23 MK17 — Edición de producto existente y conservación de sus datos
- V23 MK18 — Eliminación de productos con su confirmación
- V23 MK19 — Validación completa de creación y edición de productos
- V23 MK20 — Selector All products y My products de empresa
- V23 MK21 — Acceso a detalle y edición desde My products
- V23 MK22 — Validación completa de My products

### Messages

Bandeja con búsqueda y All/Unread/Starred; conversación, respuestas rápidas, nuevo mensaje, favoritos, eliminación y publicaciones compartidas. Se respeta el acceso por conexiones del perfil y se concreta el control comercial existente en Marketplace por separado. No se añaden filtros ni barras de herramientas.

- V23 MS01 — Composición, búsqueda y filtros All, Unread y Starred de Messages
- V23 MS02 — Conversación, mensajes propios y recibidos y marcado de lectura
- V23 MS03 — Editor de mensajes y respuestas rápidas
- V23 MS04 — Nuevo mensaje y selección del destinatario
- V23 MS05 — Marcado y retirada de conversaciones favoritas
- V23 MS06 — Eliminación de conversaciones y confirmación †
- V23 MS07 — Presentación de publicaciones compartidas dentro de Messages
- V23 MS08 — Apertura de conversación desde perfil conectado
- V23 MS09 — Lista y conversación a pantalla completa en móvil
- V23 MS10 — Validación completa de Messages

### Notificaciones

Campana, contador y panel/listado, lectura individual, Mark all as read y destinos existentes en el prototipo; pantalla móvil con Back. Sin nuevos filtros ni categorías visibles.

- V23 NT01 — Panel de notificaciones y presentación de sus elementos
- V23 NT02 — Lectura individual, Mark all as read y destinos de notificación
- V23 NT03 — Pantalla de notificaciones y retorno en móvil
- V23 NT04 — Validación completa de notificaciones

### Settings

Cinco apartados exactos: Account, Notifications, Privacy, Appearance y Subscription. Se mantienen solo campos y acciones del prototipo; los controles exclusivos de la app de pruebas no forman parte de esta pantalla cliente. Dark mantiene la indicación coming soon, sin desarrollar un modo oscuro completo por inferencia.

- V23 S01 — Composición y navegación de Settings
- V23 S02 — Edición del nombre y correo de Account
- V23 S03 — Selector de tipo de cuenta de Account †
- V23 S04 — Cambio de contraseña desde Account
- V23 S05 — Acción Delete account y alcance de eliminación †
- V23 S06 — Validación completa del apartado Account
- V23 S07 — Preferencias de notificaciones dentro de la aplicación
- V23 S08 — Preferencias de correos y guardado de Notifications
- V23 S09 — Validación completa del apartado Notifications de Settings
- V23 S10 — Opciones de visibilidad del perfil, conexiones y actividad
- V23 S11 — Opciones de contacto, mensajes e InMail †
- V23 S12 — Validación completa del apartado Privacy
- V23 S13 — Idioma, formato de fecha y zona horaria †
- V23 S14 — Tema y Compact mode de Appearance
- V23 S15 — Validación completa del apartado Appearance
- V23 S16 — Presentación de Free, Pro y acción Upgrade to Pro †
- V23 S17 — Acciones Add card y View all de facturas †
- V23 S18 — Validación completa del apartado Subscription
- V23 S19 — Presentación móvil de navegación, campos y acciones de Settings
- V23 S20 — Validación completa de la pantalla Settings

### Cierre transversal

Metadatos, manifest e iconos citados por el prototipo, comportamiento con zonas seguras y verificación integrada. No se añade offline, push ni una pantalla o aviso de instalación nuevos.

- V23 W01 — Metadatos, iconos y manifest de la experiencia móvil
- V23 W02 — Revisión integrada de navegación y continuidad entre pantallas

## Hitos para avisar al cliente

| Tarea de cierre | Pantalla o entrega lista para revisión |
|---|---|
| V23 L08 | Acceso y registro completos |
| V23 B06 | Navegación común completa |
| V23 H16 | Home y feed completos |
| V23 P16 | Perfil y About completos |
| V23 AC08 | Activity completo |
| V23 N08 | Network completo |
| V23 N11 | Invitaciones completas |
| V23 E05 | Listado y calendario Events completos |
| V23 E12 | Detalle de Events completo |
| V23 E18 | Creación y edición de Events completas |
| V23 E21 | Gestión personal de Events completa |
| V23 J04 | Listado Jobs completo |
| V23 J09 | Detalle Jobs completo |
| V23 J15 | My Jobs y gestión de ofertas completos |
| V23 C05 | Candidatos completos |
| V23 A04 | Catálogo Academy completo |
| V23 A09 | Detalles de formación completos |
| V23 A16 | Reproductor de cursos completo |
| V23 A27 | Creación y edición de cursos completas |
| V23 A30 | My Courses completo |
| V23 MK06 | Catálogo Marketplace completo |
| V23 MK11 | Detalle y contacto de producto completos |
| V23 MK19 | Creación y edición de producto completas |
| V23 MK22 | My products completo |
| V23 MS10 | Messages completo |
| V23 NT04 | Notificaciones completas |
| V23 S06 | Settings Account completo |
| V23 S09 | Settings Notifications completo |
| V23 S12 | Settings Privacy completo |
| V23 S15 | Settings Appearance completo |
| V23 S18 | Settings Subscription completo |
| V23 S20 | Settings completo |
| V23 W02 | Adaptación v23 integrada |

## Definiciones pendientes sin inventar interfaz

- **L05, Apple:** hay botón móvil sin acción en el HTML. Concretar si se conectará autenticación real y la configuración del proveedor; no inventar un formulario ni un diálogo nuevo.
- **P13, métricas:** concretar qué se cuenta como vista de perfil, aparición en búsquedas y vista de publicación. Reutilizar el bloque existente, con datos reales; no generar cifras demo.
- **E07, Register now:** concretar el resultado de registro, capacidad y diferencia respecto al interés actual de la app. El prototipo no aporta checkout: no se añade.
- **A07/A08, webinar:** concretar sala real, disponibilidad y derechos de acceso. El HTML referencia Jitsi, pero no acredita que las salas demo sean del cliente. La composición y los controles de sala son los de la referencia.
- **A14, certificados:** concretar emisor y condición de finalización; no presentar certificación profesional reconocida por inferencia del diseño.
- **MK03, filtros:** solo se definen filtros técnicos de MIG/MAG en el HTML; falta su efecto real. Concretar el mapeo de los atributos; no añadir grupos técnicos de otras subcategorías.
- **MK08, galería:** las miniaturas se muestran, pero la demo no cambia de imagen. Concretar su comportamiento antes de implementarlo; no añadir zoom, visor ni botones extra.
- **MK10, Request Information:** el formulario precargado existe, pero el envío es simulado. Concretar la recepción real para empresa y su encaje con los permisos de Messages; no añadir otro flujo visible de solicitud.
- **MS06, eliminación:** concretar si se retira la conversación solo para el participante o para ambos, sin ampliar las opciones del modal mostrado.
- **S03, cambio de tipo de cuenta:** el selector llama a una función no localizada. Concretar conservación de datos y entidades afectadas antes de cambiar el rol.
- **S05, Delete account:** concretar el alcance y la confirmación; el control está dibujado pero su flujo no está implementado en el HTML. No confundirlo con Delete test account de la app.
- **S11, privacidad/contacto/InMail:** concretar cómo se resuelven las opciones visibles entre sí. No introducir nuevas modalidades de privacidad ni mensajería.
- **S13, idioma:** concretar si el selector cambia toda la interfaz y qué traducciones se entregan. La demo no aplica los idiomas seleccionados.
- **S16/S17, suscripción/facturación:** Upgrade to Pro, Add card y View all están visibles sin integración. Concretar contratación, proveedor y facturas. Los importes de la demo no son por sí solos una tarifa contractual aprobada.

Los elementos anteriores forman parte del inventario solicitado; no se omiten del plan. Quedan explícitamente sin solución inventada hasta disponer de la regla o integración que falta.

## Orden y dependencias para trabajar por pantallas

1. **Acceso y registro (L)**, empezando por L01.
2. **Base común (B)**; sus destinos se conectan conforme se complete cada pantalla. No se da por cerrado un acceso a Marketplace inexistente.
3. **Home (H), Perfil (P) y Activity (AC)**. El bloque de métricas y cursos completados depende de las fuentes reales; no anunciar cierre antes de disponer de ellas.
4. **Network e invitaciones (N)** y **Messages/Notificaciones (MS/NT)**. Preparan la continuidad de contactos y contenidos compartidos; el trabajo existente se conserva si coincide.
5. **Events (E)** por listado, detalle, formulario y gestión personal; completar envío a contactos usando Messages.
6. **Jobs y Candidatos (J/C)** por listado, detalle, gestión y Applicants.
7. **Academy (A)** por catálogo, detalles, reproductor, creación y My Courses; sus cierres pueden producirse por separado.
8. **Marketplace (MK)** por catálogo, detalle, formulario y My products. El modelo y almacenamiento se construyen dentro de las tareas visibles que los necesitan; no son una pantalla adicional.
9. **Settings (S)** por cada uno de sus cinco apartados, resolviendo antes sus definiciones pendientes.
10. **Cierre transversal (W)**. Cada pantalla ya ha tenido su propia revisión móvil; esta tarea verifica la continuidad final.

Se puede adelantar una pantalla independiente para una entrega al cliente, manteniendo las dependencias de sus controles. Este orden no autoriza a desarrollar todo automáticamente ni a desplegar.

## Fuentes y trazabilidad

- [Prototipo HTML v23](../../prototype/weldoov23/weldoo-v23.html).
- [Revisión funcional, diferencias con la app y capturas](review-v23-prototype-and-implementation-plan-es.md).
- [Inventario de declaraciones del prototipo](review-v23-function-inventory.json).

Este listado sustituye la agrupación amplia del primer informe para planificar tareas. En caso de conflicto con recomendaciones anteriores de conservar controles adicionales de la app, prevalece el requisito posterior del usuario: las pantallas deben igualar los controles y acciones del prototipo.

