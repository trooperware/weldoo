# Weldoo v23: revisión funcional y propuesta de adaptación

Fecha: 23 de octubre de 2026. Estado: propuesta para acordar alcance; no se ha implementado v23.

Actualización de planificación: el [listado V23 de tareas pequeñas y cierres por pantalla](weldoo-v23-task-plan-es.md) recoge el requisito posterior del usuario de igualar los controles y funcionalidades del prototipo, sin añadir acciones. Ese criterio prevalece sobre las propuestas de alcance y de conservación de controles adicionales de este informe inicial.

## Qué se ha revisado y qué significa cada estado

Se han contrastado el PDF completo de dos páginas, el HTML v23, el HTML v21 disponible y el código actual de `app/src/`. Se ha recorrido el prototipo en navegador, con las demos de profesional y empresa, en escritorio y móvil. También se han revisado funciones heredadas que no cambian entre HTML, para recuperar diferencias pendientes respecto a la aplicación.

El inventario de código identifica 101 bloques de diferencias entre v21 y v23 y 497 declaraciones de funciones en v23: 54 añadidas, 47 modificadas y 396 con cuerpo idéntico; desaparecen tres declaraciones de My Activity. Son declaraciones, incluidas funciones internas y nombres repetidos, no 497 funcionalidades de producto. El [anexo de funciones](review-v23-function-inventory.json) permite rastrear las líneas. Los cambios de CSS, datos, HTML y funciones asignadas a `window` se revisan además por separado.

- **Navegador:** se ha abierto la pantalla o realizado la interacción indicada. No demuestra persistencia de la aplicación.
- **Código:** comportamiento identificado en el HTML o la aplicación; no implica prueba funcional completa.
- **Existe en app:** hay implementación local aprovechable. La aceptación, las migraciones y el despliegue se tratan por separado.
- **Pendiente:** diferencia de producto o implementación que debe entrar en una entrega.
- **Decisión:** el material es contradictorio o modifica reglas de producto que hay que acordar.

Esta revisión no certifica cada combinación de datos, todos los navegadores, un dispositivo iOS/Android físico ni el backend desplegado. No se han enviado mensajes a usuarios reales, creado cuentas reales, contratado planes ni ejecutado cambios remotos. Las acciones de prueba se limitan al estado temporal del HTML demo. No se modifican los prototipos originales, el código de producto, las migraciones ni los planes históricos.

## Acceso en navegador y problema de la vista previa

El enlace facilitado, `http://127.0.0.1:5501/weldoo-v23.html`, cargaba el login pero producía dos errores de sintaxis, mostraba código JavaScript como texto y fallaba en Create account con `switchTab is not defined`.

La inspección del documento servido identifica una inserción de Live Server dentro de la cadena HTML del generador de certificados, antes del `</body>` de esa cadena. El archivo original no contiene esa inserción. Una vista temporal del mismo directorio mediante servidor estático, solo en `127.0.0.1:5502`, carga el HTML sin modificaciones: funcionan registro visual, login demo y navegación. Los errores anteriores pertenecen al puerto 5501; la consulta de errores de la revisión en 5502 no devolvió errores JavaScript.

No hace falta subir el prototipo a un servidor externo. La incompatibilidad de la recarga automática no debe registrarse como defecto del producto Weldoo.

Las capturas están en [assets/v23-review](assets/v23-review/). Las medidas usadas son CSS efectivas: 390 px en móvil, 767 px en la comprobación intermedia, y 1200/1440 px en escritorio. El navegador tiene un factor de zoom de 1,2; no se confunden las dimensiones solicitadas al visor con `innerWidth`.

### Evidencias de los recorridos principales

| Recorrido | Resultado comprobado | Captura |
|---|---|---|
| Feed: Repost | Abre modal con comentario opcional; cancelado sin publicar. | [Modal](assets/v23-review/feed-repost-desktop.jpg) |
| Feed: Copy link / Send to contact | Portapapeles verificado y selector de contactos abierto; no se envía a nadie. | [Selector](assets/v23-review/feed-send-contact.jpg) |
| Events: Share in feed | Abre comentario y previsualización del evento; cancelado. | [Compartir evento](assets/v23-review/event-share-feed.jpg) |
| Activity público | Carlos Ruiz tiene Posts y Comments; ambos muestran su actividad demo. | [Perfil ajeno](assets/v23-review/public-profile-activity.jpg) |
| Activity móvil | Contenido recortado a la derecha; no hay scroll horizontal general. | [Recorte](assets/v23-review/profile-activity-mobile.jpg) |
| Publicar en móvil | Botón flotante abre editor completo con Photo/Video y Post deshabilitado si está vacío. | [Editor](assets/v23-review/composer-mobile.jpg) |
| Filtro móvil Events | Panel inferior abre y Virtual cambia los resultados. | [Panel](assets/v23-review/events-filter-sheet-mobile.jpg) |
| Jobs móvil | Detalle completo y barra de candidatura/guardado. | [Oferta](assets/v23-review/job-detail-mobile.jpg) |
| Mensajes y notificaciones | Lista, conversación, back y notificaciones completos en móvil. | [Chat](assets/v23-review/chat-mobile.jpg), [notificaciones](assets/v23-review/notifications-mobile.jpg) |
| Marketplace: publicar | Aviso de éxito, sin incorporar el producto temporal al catálogo de cinco productos propios. | [Resultado simulado](assets/v23-review/marketplace-publish-simulated.jpg) |
| Marketplace: detalle / edición | Detalle y formulario precargado con categorías, marca, specs y medios. | [Detalle](assets/v23-review/marketplace-product-detail.jpg), [creación](assets/v23-review/marketplace-create-product.jpg) |
| Candidatos | Se abre tablero de etapas y campo de notas; sin cambiar candidatos reales. | [Tablero](assets/v23-review/applicants-stages-notes.jpg) |
| Academy | Reproductor, cambio de progreso demo, builder y selector de tipos de lección. No se publica el curso temporal. | [Reproductor](assets/v23-review/academy-player-mobile.jpg), [builder](assets/v23-review/academy-course-builder.jpg) |

## Conclusiones que cambian el alcance

1. **El changelog es insuficiente para planificar la entrega.** Omite Marketplace completo, cambios de perfil, filtros de empresa, modales de edición, adjuntos de Jobs y buena parte de las interacciones móviles.
2. **Marketplace es un área nueva respecto al v21 de esta carpeta y a la app.** El PDF dice que existía desde v21, pero nuestro HTML v21 no contiene `openMarketplace`, secciones ni estilos de Marketplace. Hay que tratarlo como una ampliación independiente hasta aclarar la versión de origen.
3. **Hay que recuperar compartir Events.** El prototipo ofrece Copy link, Share in feed y Send to contact. La app implementa Copy link; los otros dos flujos siguen pendientes. No aparecen como novedades v23 porque ya estaban en v21, pero continúan siendo diferencias funcionales.
4. **Compartir publicaciones no empieza de cero.** La app local ya tiene Copy link, Repost y Send to contact. Sus documentos de validación registran límites y trabajo de publicación pendiente; no se deben repetir como tareas nuevas ni dar por desplegados.
5. **Activity pasa al perfil y se hace pública por usuario.** La app conserva `/activity` privada y pestañas propias sin Activity; los perfiles ajenos no tienen esa pestaña. Es una ampliación funcional además de un cambio de ubicación.
6. **Móvil implica rediseño de interacciones.** Botón flotante, editor a pantalla completa, paneles inferiores, eventos con primera tarjeta destacada, cursos compactos, candidatura fija y chat a pantalla completa requieren unidades específicas.
7. **Un botón o un aviso de éxito no prueba una función completa.** En Marketplace hay publicación y filtros simulados; también hay controles de planes, métricas y recomendaciones que no respaldan reglas reales de producto.

## Contradicciones y decisiones de referencia

| ID | Evidencia | Propuesta para acordar |
|---|---|---|
| D01 | PDF: Home, Network, Jobs, Events, Messages. HTML y navegador: Home, Network, Events, Jobs, Academy. | Conservar inicialmente el orden y Academy del HTML; Messages sigue accesible en cabecera. Confirmar composición definitiva antes de cambiarla. |
| D02 | PDF: Marketplace ya estaba en v21. HTML v21 disponible: no existe. | Planificar un área nueva; confirmar si hay otro v21/v22 de origen que deba contrastarse. |
| D03 | v23 elimina My Activity del menú e incorpora Activity al perfil propio y ajeno. | Añadir Activity al perfil, conservar `/activity` como acceso compatible durante la transición y redirigir después de validar equivalencia. Saved solo para el propietario. |
| D04 | Los filtros públicos de Activity son dinámicos; Posts sigue apareciendo aunque se use contenido demo de sustitución. El perfil propio mantiene los cuatro filtros. | Dinámicos según contenido visible real para perfiles ajenos; definir un vacío real para quien no tiene actividad. No inventar publicaciones de sustitución. |
| D05 | La demo de empresa ofrece crear cursos; la app exige `training_provider` para gestionar Academy. | Decidir si se amplían los creadores. No cambiar permisos porque un botón de la demo esté visible. |
| D06 | Marketplace permite Request Information sin exigir una conexión previa; la mensajería actual sí exige conexión aceptada. | Definir solicitudes comerciales: mensaje solo entre conexiones, solicitud de contacto o canal comercial específico. No abrir mensajes globales como efecto lateral. |
| D07 | Jobs retira What we offer y Benefits, pero la app ya guarda beneficios. | Confirmar si desaparecen de la interfaz; conservar los datos existentes y evitar borrados o pérdida al editar. |
| D08 | Hay código de Products en el perfil, pero no se renderiza su botón en la barra de pestañas observada. | Confirmar si Products debe ser una pestaña pública de empresa, solo gestión privada o quedar en Marketplace. No contar la pestaña como operativa. |
| D09 | El HTML muestra precios, inscripciones, certificados, métricas y planes demo. | Separar catálogo/interés de matrícula, aprendizaje, certificación, analítica y suscripciones. Acordar qué ampliaciones entran en esta versión. |
| D10 | PDF presenta metaetiquetas PWA como nuevas. En ambos HTML ya están manifest y las metaetiquetas citadas; cambia `viewport-fit=cover`. La carpeta v23 solo contiene PDF y HTML. | Encargar metadatos, iconos y manifest como entrega real. No prometer instalación, offline ni notificaciones push por copiar esas etiquetas. |

## Inventario funcional: autenticación y navegación

| ID | Función o cambio | Evidencia del prototipo y comprobación | Situación en app / trabajo |
|---|---|---|---|
| AU01 | Login y registro con igual ancho | `.auth-card`, línea 90; navegador abre ambas pestañas. | `auth-card.tsx` compartido ya limita a 448 px. Revisar visualmente; no rehacer autenticación. |
| AU02 | Retirada de Demo access y campos precargados | HTML ya no muestra credenciales ni rellena email/contraseña. | `sign-in-form.tsx` aún muestra el bloque Demo access. Retirada pendiente. |
| AU03 | Login móvil a pantalla completa | Pestañas segmentadas, inputs/botones grandes, márgenes y zonas seguras. | Adaptación parcial existente hasta 480 px; v23 cambia hasta 760 px. Revisar transición 480-760. |
| AU04 | Continue with Apple | Visible solo en móvil, comprobado en login. Sin acción asignada al botón. | No existe proveedor Apple en la interfaz actual. Decidir integración real o exclusión de la primera entrega; no añadir botón inerte. |
| AU05 | Google, LinkedIn, recuperación y alta por rol | Flujos heredados del prototipo; pestaña de alta inspeccionada. | La app tiene OAuth, recuperación y onboarding reales. Conservar sus validaciones y retornos. No se crea una cuenta demo para aceptar términos. |
| NV01 | Marketplace en navegación de escritorio | `buildNav`, navegador muestra seis destinos. | La app tiene cinco. Añadir cuando exista un destino útil de Marketplace. |
| NV02 | Barra inferior móvil | Navegador confirma cinco destinos con Academy. | Ya existe barra inferior en app. Ajustar icono Network, tamaños y D01; conservar estado activo y badges reales. |
| NV03 | Drawer móvil | Perfil, Marketplace, Settings, Log out; abierto en navegador. | Ya hay drawer con My Activity y sin Marketplace. Reorganizar tras Activity y Marketplace. |
| NV04 | Retirada de My Activity del menú de escritorio | Diferencia HTML y nueva pestaña de perfil. | Requiere transición compatible, no retirada aislada del acceso. |
| NV05 | Zonas seguras y altura útil | Nuevas variables para cabecera/barra; editor usa `visualViewport`. | Revisar cabecera, teclado, barras y modales juntos. Prueba física móvil pendiente. |
| NV06 | Navegación directa, atrás y recarga | Marketplace y productos generan hashes; su restauración no está completa en `navigateToHash`. Home móvil llegó a mostrar feed conservando hash de producto. | Usar rutas reales; aceptar retorno a filtros, detalle directo, recarga y botón atrás como criterios de cada entrega. |

## Inventario funcional: Home y feed

| ID | Función o cambio | Evidencia del prototipo y comprobación | Situación en app / trabajo |
|---|---|---|---|
| HF01 | Titular sin empresa añadida | Sidebar y publicaciones propias usan Senior Welding Engineer. | La app usa `profiles.headline` real, no el texto demo. Revisar presentación, sin sustituir titulares por constantes. |
| HF02 | Open to work / Hiring en sidebar | Estado cambiado en navegador; aparece en Network al navegar. | Hay disponibilidad profesional y estado de organización, pero `HomeProfileCard` no los muestra. Añadir lectura y badge; definir si el profesional puede indicar Hiring. |
| HF03 | Botón flotante de publicación móvil | `m-fab` aparece solo en Home; abre editor. | Pendiente. Mantener el mismo editor y endpoint existentes. |
| HF04 | Editor móvil a pantalla completa | Navegador: cerrar, Post y Photo/Video; controles y layout nuevos. | Pendiente de adaptación visual y de foco/teclado. |
| HF05 | Texto conservado al pasar a foto/vídeo | `mComposerMedia`, `_mCarryText`, wrappers de paso 2; revisión de código. | Añadir sin perder texto al cambiar de modo ni fingir subida de vídeo. Falta prueba con archivos y teclado de dispositivo. |
| HF06 | Texto, fotos múltiples y carrusel | Heredados; formularios y código inspeccionados. | Ya existen en app, incluida foto sin texto. Mantenerlos como regresión al adaptar el editor. |
| HF07 | Vídeo | Prototipo ofrece selección y publicación local. | App solo permite previsualizar. Almacenamiento, reproducción y publicación reales requieren entrega aparte. |
| HF08 | Like, comentarios, edición y eliminación propios | Heredados; nuevos estilos y etiquetas móviles. | Ya existen en app. Revisar permisos, errores y accesibilidad al cambiar tarjetas. |
| HF09 | Repost con comentario opcional | Modal abierto y documentado en navegador. | Implementado localmente. `0036_feed_reposts.sql` pendiente según validación local; no dar por activado en producción. |
| HF10 | Share > Copy link | Menú abierto; portapapeles comprobado: URL con `#post-1`. | App local tiene URL real `/posts/UUID`. Conservarla y comprobar despliegue, no copiar hashes incompletos del prototipo. |
| HF11 | Share > Send to contact | Selector de contactos abierto en navegador; búsqueda/checkboxes. | Implementado localmente con conexiones aceptadas y resultados parciales. Mantener esa semántica, no tomar conversaciones demo como permisos. |
| HF12 | Guardar publicación | En v23 la barra usa Like / Comment / Repost / Share; código y menú de guardado deben contrastarse con app. | App ya guarda. Mantener una entrada visible/accesible; no eliminar funcionalidad al copiar la barra. |
| HF13 | Carga progresiva y fin de feed | Feed carga ocho posts demo y muestra fin de lista. | App ya implementa carga, reintento y deduplicación. Regresión, no nueva infraestructura. |
| HF14 | Invite members | Formulario heredado con acción de demo. | App lo muestra deshabilitado y avisa de indisponibilidad. Si entra, necesita entrega real de invitaciones; no forma parte automática del responsive. |
| HF15 | Compartidos de Jobs/Events dentro del feed | Código del prototipo inserta tarjetas/anuncios y eventos compartidos. | Revisar como integración explícita por contenido. Compartir Events está pendiente; publicar una oferta no autoriza inventar una publicación automática. |

## Inventario funcional: perfiles, Activity y Network

| ID | Función o cambio | Evidencia del prototipo y comprobación | Situación en app / trabajo |
|---|---|---|---|
| PN01 | Activity propio dentro del perfil | Navegador: Posts, Comments, Reactions, Saved; filtros laterales. | Reutilizar consultas y tarjetas de `/activity`; incorporar pestaña y selección en URL. |
| PN02 | Activity de perfiles ajenos | Carlos Ruiz: Posts + Comments; abierto y cambiado de filtro. Otros usuarios tienen reacciones o solo Posts. | Pendiente. Consultar por propietario visitado, aplicar visibilidad del contenido y paginar. |
| PN03 | Saved privado | El prototipo lo reserva al propietario. | Mantener separado de las consultas públicas. La consulta actual solo obtiene el usuario de sesión; no basta con añadirle un ID por URL. |
| PN04 | About mantiene al usuario visitado al volver de Activity | `_currentProfilePerson` sustituye uso de perfil propio. | Evitar mezclar datos de sesión y propietario de la ruta. Pruebas con dos usuarios. |
| PN05 | Perfil con columna lateral | Se añaden recomendaciones y, en perfil propio, métricas/completitud; navegador confirma la columna. | La app no reproduce este bloque completo. Definir recomendaciones y completitud reales. Métricas demo no equivalen a analítica. |
| PN06 | Retirada de estadísticas del encabezado ajeno | `buildProfileStats` pasa a devolver vacío; quedan conexiones junto a identidad. | La app aún renderiza estadísticas en perfiles. Simplificar según v23 y conservar conexiones reales. |
| PN07 | Tipo de negocio en About | Sustituye Company type; comprobado en empresa. | Los datos y badges de tipos de negocio ya existen. Cambiar ubicación/presentación sin perderlos. |
| PN08 | Estado actual desde encabezado | Menú No status / Open to work / Hiring, estado actualizado en navegador. | App edita organización mediante formulario. Definir edición directa, permisos y valores válidos por rol. |
| PN09 | Message condicionado a conexión | Carlos Ruiz muestra botón deshabilitado y explicación; código abre/reutiliza conversación si conectado. | App ya tiene acceso a mensajes por conexión. Revisar continuidad y tooltip, no abrir permisos nuevos. |
| PN10 | Conexiones en común | Enlace abre contactos comunes; pasa de bloque estadístico a encabezado. | App ya tiene consulta y modal reales. Reutilizarlos; el contador propio no debe mostrar contactos comunes de otra persona. |
| PN11 | Experiencia, educación y cursos completados | Secciones heredadas visibles; perfil propio demo llega a mostrar `undefined` en empresas de experiencia. | App tiene perfil básico, certificaciones declaradas y competencias; historial estructurado y cursos completados son ampliaciones distintas. No copiar datos demo. |
| PN12 | Filtro Type of business | Navegador filtra Service Provider y deja tres empresas. | Catálogo de negocio ya existe; falta su uso en filtros/consulta de Network. |
| PN13 | Exclusión Role / Type of business | Al seleccionar Service Provider se deshabilita Role; comprobado. | Añadir regla coherente en UI, URL y servidor; decidir tratamiento de filtros incompatibles. |
| PN14 | Network móvil | Grid de dos columnas, acciones circulares, búsqueda arriba y cabecera People. | Adaptar composición existente manteniendo solicitudes y filtros reales. |
| PN15 | Invitaciones, conectar/retirar y People | Heredados; navegación y estados inspeccionados. | Ya existen en app. Conservar el uso de conexiones aceptadas, aunque el HTML derive People de `mutual > 0`. |
| PN16 | Products de empresa | Función `buildProfileProductsTab` presente; no hay botón Products en las pestañas observadas de empresa. | D08. No tratar código sin acceso como funcionalidad cerrada. |

## Inventario funcional: Events

| ID | Función o cambio | Evidencia del prototipo y comprobación | Situación en app / trabajo |
|---|---|---|---|
| EV01 | Tarjeta con modalidad en imagen | In person / Virtual sustituyen badge de fecha; navegador lo confirma. | Ajustar tarjeta actual y no duplicar modalidad en metadatos. |
| EV02 | Primera tarjeta móvil destacada y resto compactas | Navegador muestra el cambio y abre detalle desde listado. | Pendiente de composición; todas las tarjetas deben conservar un acceso por teclado. |
| EV03 | Buscar, filtros y calendario | Filtro Virtual aplicado en móvil, resultados cambian; calendario existe en código heredado. | App ya tiene filtros/calendario. Adaptar paneles inferiores sin rehacer consultas. |
| EV04 | Compartir: copiar enlace | Menú real del prototipo. | Existe en app. Mantener URL canónica y alternativa manual si falla portapapeles. |
| EV05 | Compartir evento en feed | Modal abierto con comentario opcional y tarjeta del evento. | Pendiente. Necesita relación/referencia al evento y presentación común en feed/detalle/actividad. |
| EV06 | Enviar evento a contactos | Selector abierto en navegador. | Pendiente. Reutilizar selección de contactos y mensajería, añadiendo representación canónica de evento. |
| EV07 | Editar borradores y publicados en modal | Nuevo botón Edit; modal abierto desde evento publicado del perfil empresa. | La app ya gestiona contenidos, pero con otro editor. Adaptar UX preservando ID, estado, campos y retorno. |
| EV08 | Agenda con dos horas y descripción | Add day comprobado: inicio, fin y descripción opcional; autofoco en título. | Modelo actual: `title` + `timeRange`. Decidir compatibilidad/migración antes de estructurar horas y descripción. |
| EV09 | Ponentes y autofoco | Funciones añaden foco al nombre; fotografía de ponente existe en demo. | App guarda nombre/rol sin foto. Tratar foto como subentrega si se pide paridad, con almacenamiento y conservación al editar. |
| EV10 | Guardar, inscripción, gestión y calendario externo | Funciones heredadas: registro demo, guardados, Google/Outlook/ICS. | App tiene interés y guardado, enlaces/calendario. Interés no es plaza reservada ni pago; cerrar D09 antes de ampliar. |

## Inventario funcional: Jobs y Academy

| ID | Función o cambio | Evidencia del prototipo y comprobación | Situación en app / trabajo |
|---|---|---|---|
| JA01 | Jobs móvil: lista y detalle completo | Lista, detalle y confirmación de candidatura abiertos; barra Apply/Save fija. | Adaptar componentes existentes; evitar que barra/teclado tape requisitos o acciones. |
| JA02 | Supresión de What we offer / Benefits | Diferencia del HTML y formulario comprobado. | D07 antes de modificar campos existentes. |
| JA03 | Adjuntos de ofertas | Nuevo patrón común de archivos; formulario admite PDF/DOC/DOCX/TXT, hasta 10 MB; detalle muestra descargas. | No hay flujo equivalente de adjuntos en la gestión de Jobs actual. Requiere datos, Storage, permisos y descargas reales. |
| JA04 | Modal de edición de Jobs | Abierto desde oferta publicada en perfil de empresa. | Reutilizar actualizaciones existentes. Guardar debe actualizar el registro; no duplicar ni retirar la oferta al abrir/cancelar. |
| JA05 | Candidatura y guardados | Confirmación de candidatura revisada; guardados heredados. | App ya persiste candidaturas/guardados. Conservar semántica y validaciones. |
| JA06 | Tablero de candidatos y notas | Navegador: Applied / Reviewed / Selected / Discarded, Add note, View profile. | App tiene estados applied/viewed/contacted/rejected, sin tablero/notas equivalentes. Es pendiente heredado; necesita decisión de estados, no traducción automática. |
| JA07 | Academy móvil en filas compactas | Navegador: miniatura, nivel y metadatos; tarjeta completa abre curso. | Adaptación pendiente. Conservar foco y enlaces accesibles aunque se oculte View course. |
| JA08 | Edición de cursos publicados en modal | Cambio de código elimina restricción de editar solo borradores. | Gestor de app ya permite edición según reglas actuales. Cambiar contenedor/retorno, sin perder campos. Acceso del centro no ensayado con nueva cuenta. |
| JA09 | Curso presencial: agenda/horarios y detalle | Detalle abierto; agenda nueva usa dos horas y descripción; Topics desaparece del detalle. | Catálogo/detalle básico existen; programa presencial y datos ricos necesitan contraste y subentrega propia. |
| JA10 | Webinars y sala de espera | Heredados, con cuenta atrás/unirse en el código. | App tiene catálogo/interés; no equivale a sala webinar propia. Mantener como ampliación. |
| JA11 | Reproductor de aprendizaje y progreso | Curso abierto; Mark as complete cambia 3/9 (33%) a 4/9 (44%) en estado demo. | App no tiene lecciones/progreso equivalentes. Pendiente heredado, fuera del mero catálogo. |
| JA12 | Constructor de cursos | Navegador: capítulos/lecciones; selector Text, Video, Video+Text, Image, Image left/right+Text, Quiz. | Área de autoría pendiente. No cabe como cambio de estilo del gestor actual. |
| JA13 | Evaluaciones y certificados | Funciones heredadas de quiz, finalización e impresión/descarga; no se emite certificado en esta revisión. | Necesita modelo de progreso, reglas de superación y emisión real. No inferir homologación por el diseño demo. |
| JA14 | Retorno a Academy / builder | Botones de vuelta y contenedor del reproductor cambian. | Incluir retorno y conservación del contexto en futura entrega de aprendizaje. |
| JA15 | Empresas como creadoras de cursos | La demo de empresa muestra Create course y permite abrir builder. | D05: la app exige centro activo/completo. Ampliar solo tras acuerdo de regla y modelo. |

## Inventario funcional: Marketplace

Todo el bloque es pendiente en la app: no se han localizado rutas, tablas, consultas ni almacenamiento de productos. No es solo añadir una opción al menú.

| ID | Función | Comprobación / alcance real de la demo |
|---|---|---|
| MK01 | Catálogo y categorías | Navegador: 17 productos y ocho categorías; cifras demo, no objetivo de contenido real. |
| MK02 | Subcategorías y búsqueda | Se seleccionó Welding Equipment > MIG/MAG; catálogo queda en dos productos. Búsqueda por nombre/empresa/tags presente en código. |
| MK03 | Alternar tarjetas/lista | Botones Card view/List view y comportamiento CSS identificados. Se debe conservar selección y resultados. |
| MK04 | Filtro técnico por subcategoría | Modal inspeccionado; MIG/MAG tiene proceso, corriente, tecnología, alimentación, material, uso y ciclo. Otras subcategorías muestran vacío. |
| MK05 | Efecto real de filtro técnico | Al aplicar >300 A quedan los mismos dos productos, incluido uno de 220 A. El filtrado del catálogo no usa ese estado. Falta implementación funcional. |
| MK06 | Detalle | Navegador: descripción, especificaciones, empresa, fabricante, categoría/subcategoría y documentos. No hay carrito ni checkout en este flujo. |
| MK07 | Galería de imágenes | Formulario permite hasta seis fotos, pero detalle genera tres miniaturas sin acción de cambio; solo muestra imagen principal o placeholder. |
| MK08 | Request Information | Modal abierto con destinatario y mensaje precargado. La función Send solo cierra y muestra éxito: no integra mensajería real. D06. |
| MK09 | Descarga de documentos | Funciona con `dataUrl`; documentos demo sin contenido solo muestran aviso. No certificar descargas reales por ver un nombre de archivo. |
| MK10 | All products / My products | Comprobado con empresa: cinco productos propios; profesional no muestra la gestión. En app, pertenencia por ID, no por igualdad de nombre comercial. |
| MK11 | Crear producto | Formulario abierto: nombre, categoría/subcategoría dependientes, marca, New/Special offer y descripción. |
| MK12 | Fotos y especificaciones | Editor de hasta seis imágenes y tabla clave/valor dinámica; inspección del formulario/código. Subida y retirada real no probadas con archivos. |
| MK13 | PDF adjuntos | Formulario anuncia PDF y 10 MB por archivo; reutiliza utilidades de adjuntos. La validación real debe estar también en servidor. |
| MK14 | Borrador y publicar | Ensayo con producto temporal ficticio: aparece Product published, pero My products permanece en cinco y no incorpora el producto. `_cpfSubmit` solo actualiza si ya existe ID. |
| MK15 | Editar producto | Abierto y precargado desde un producto propio; marca, specs, imagen y categoría se rellenan. Código no permite vaciar algunas listas existentes al guardar. |
| MK16 | Eliminar producto | Botón y confirmación identificados; no se ejecuta borrado. La app necesita permisos del propietario y política de archivo/eliminación definida. |
| MK17 | Productos en perfil | Hay renderer sin botón visible en la navegación de perfil. D08. |
| MK18 | Móvil | Categorías horizontales y grid compacto. Las subcategorías se ocultan en CSS móvil; revisar cómo llegar a ellas y a sus filtros técnicos desde móvil. |
| MK19 | Recarga y enlace directo | La demo genera `#marketplace`, `#create-product`, `#product-ID`, sin restauración completa de esos hashes. La app debe tener rutas propias. |

## Inventario funcional: mensajería, notificaciones, Settings y PWA

| ID | Función o cambio | Evidencia / situación de app |
|---|---|---|
| MS01 | Chat móvil a pantalla completa | Abierto: back, cabecera, burbujas propias alineadas a derecha, respuestas rápidas y editor inferior. App ya tiene mensajes; adaptar UX y teclado. |
| MS02 | Búsqueda, no leídos, favoritos y eliminar conversación | Navegador muestra All/Unread/Starred, Star y Delete conversation. App tiene búsqueda, lectura y respuestas rápidas; favoritos/borrado no tienen equivalente localizado. Pendiente heredado con reglas propias de borrado por participante. |
| MS03 | Mensaje desde perfil conectado | Nueva función abre/reutiliza conversación; app ya posee continuidad y acceso por conexión. Regresión funcional, no nueva mensajería. |
| MS04 | Previsualización de contenido compartido | Publicaciones ya tienen implementación local en app; eventos y productos precisan representaciones propias. Mantener control de visibilidad al retirar el contenido. |
| NT01 | Notificaciones móviles a pantalla completa | Abiertas: volver, lista y Mark all as read. App ya tiene notificaciones persistidas; adaptar presentación conservando tipos reales. |
| ST01 | Account / Notifications / Privacy / Appearance / Subscription | Pantallas heredadas; Privacy y Subscription inspeccionadas en navegador. App tiene estructura S01, pero preferencias se presentan como futuras. Mantener backlog explícito S02+; no asumir que switches del HTML guardan. |
| ST02 | Cambio de tipo de cuenta | El HTML llama `changeAccountType` desde Settings, sin definición localizada. La app tiene roles de alta y edición específicos; cambiar rol necesita reglas de migración y propiedad. |
| ST03 | Free / Pro, tarjeta y facturas | Controles y precios demo visibles; no se pulsa contratar ni Add card. No hay sistema de suscripción equivalente en app ni especificación comercial aprobada. |
| PW01 | PWA básica | Revisar manifest, iconos, theme-color, Apple metadata y `viewport-fit`. La app solo declara título/descripción en layout y tiene favicon. |
| PW02 | PWA avanzada | Instalación, offline, actualización y push no están demostrados por estas metaetiquetas. Tratar como alcance separado si se desea. |

## Defectos y límites que no conviene trasladar desde el prototipo

| Hallazgo | Tipo de evidencia | Acción para el plan |
|---|---|---|
| Activity móvil queda recortada | Navegador a 390 px: panel entre x=180 y x=461,93, aunque el viewport y `scrollWidth` general son 390. Captura `profile-activity-mobile.jpg`. | Diseñar filtros horizontales o selector en móvil; medir rectángulos visibles, no solo ausencia de scroll horizontal. |
| Share del feed aparece desplazado y puede quedar fuera de pantalla | Navegador: menú a y=742,58-820,18 en viewport de 750 de alto; a mayor altura aparece sobre otra tarjeta. Copy link se pudo completar a 1200 de alto. | Conservar el portal y límites al viewport de la implementación actual; no copiar la posición del HTML. |
| Publicación de producto sin producto y filtros sin efecto | Ensayos MK05/MK14 + código. | Criterios de persistencia y resultados reales antes de mostrar éxito. |
| Productos y solicitud comercial parcialmente simulados | Código y modal. | Galería, descargas, solicitudes y estados de publicación necesitan desarrollo real. |
| Identidad demo mezclada tras entrar como empresa | Navegador conserva Demo User/titular profesional en sidebar y estado Open to work, aunque la gestión y el nombre del perfil son de empresa. | Usar sesión y entidad por rol; no tomar constantes ni estados globales del HTML como modelo. |
| Experiencia propia muestra `undefined` | Navegador en perfil demo profesional. | Estados incompletos reales; no copiar defectos de los datos de muestra. |
| Contadores, recomendaciones y progreso inicial inventados | Código y pantalla. | Consultas reales o vacío honesto; analítica/inscripción no se derivan de números demo. |
| Enlaces directos incompletos | Código de router/hash y navegación observada. | Probar URL directa, recarga y atrás en cada entrega. |
| Pestaña Products sin acceso | Código y perfil de empresa inspeccionado. | Resolver D08 antes de presupuestarla como pantalla cerrada. |

## Plan de trabajo propuesto

Los IDs siguientes son nuevos y locales. No cambian los IDs v21 ni el orden de los planes sincronizados con Jira. Tamaño relativo: P = cambio acotado, M = varios componentes/flujo, G = datos, permisos y varias pantallas. No son estimaciones de horas ni compromisos de calendario.

| Orden | Entrega | Contenido y aceptación principal | Tamaño / dependencias |
|---|---|---|---|
| 0 | V23-00: acordar referencia y alcance | Resolver D01-D10; mantener inventario de funciones incluidas, excluidas y heredadas. Definir si Marketplace, LMS, ATS, invitaciones y Apple entran ahora. | P; antes de reglas nuevas. |
| 1 | V23-01: cerrar base local de compartir publicaciones | Revisar aceptación de Share/Repost/Send y fotos sin texto; comprobar necesidad de 0036 en destino, sin repetir implementación. Proponer publicación como entrega separada cuando proceda. | P/M; documentación local existente. |
| 2 | V23-02: login y navegación compartida | Retirar Demo access; ancho/login móvil, iconos, áreas seguras, menú definitivo y destinos útiles. Sin enlaces a pantallas inexistentes. | M; D01/D03/Apple. |
| 3 | V23-03: perfil y Activity propio | Integrar Activity reutilizando `/activity`, URL/filtros/paginación, compatibilidad de acceso, estado y About. Móvil legible y guardados privados. | M; D03/D04. |
| 4 | V23-04: Activity público | Publicaciones/comentarios/reacciones por perfil, categorías con datos visibles, vacíos y errores. Verificar con propietario, otro miembro y visitante; contenido borrado/privado no reaparece. | G; V23-03 + decisión de visibilidad. |
| 5 | V23-05: compartir Events | Copy link conservado; compartir al feed y enviar a contactos con comentario/previsualización; enlace canónico y referencia viva. Cancelar no escribe; éxito refleja resultado persistido. | G; patrón local de compartir publicaciones. |
| 6 | V23-06: Home y editor móvil | Botón flotante, pantalla completa, Photo/Video, conservación del texto, cierre/foco/errores; regresar a Home mantiene contexto. Vídeo real se mantiene como entrega aparte si no se aprueba. | M; V23-02, regresión V23-01. |
| 7 | V23-07: Network y perfil visual | Filtro Type of business y exclusión con Role en URL/UI/consulta; badges, About y panel lateral. Conexiones y mensajería mantienen permisos actuales. | M; D04 y datos de organización existentes. |
| 8 | V23-08: listados, filtros y detalles móviles | Network, Events, Jobs, Academy; paneles inferiores, eventos destacados/compactos, cursos como filas, candidatura fija y navegación de retorno. | G; por áreas, sin CSS global indiscriminado. |
| 9 | V23-09: Messages y Notifications móviles | Chat/lista/notificaciones completos con teclado, zonas seguras, contador/lectura reales y vista de contenido compartido. | M; V23-02; V23-05 para preview de evento. |
| 10 | V23-10: edición de Jobs/Events/Courses | Modales y edición de publicados/borradores; ID y estado se conservan, cancelar no duplica ni retira. Preservar audiencia, agenda, ponentes, imágenes y filtros del gestor. | G; D05/D07. |
| 11 | V23-11: agenda y ponentes | Horas/descripción, compatibilidad con `timeRange`, fotos de ponentes si se incluyen; mostrar lo guardado en detalle. | M/G; decisión de modelo. |
| 12 | V23-12: adjuntos de Jobs | Subir/listar/retirar/descargar archivos autorizados con límites reales y recuperación de errores; permisos de propietario y lectores del anuncio. | G; Storage y modelo nuevo. |
| 13 | V23-M01: modelo de Marketplace | Producto, propietario por ID, taxonomía, specs, imágenes, archivos, draft/published/archived, validación, RLS e índices. Definir solicitud comercial. | G; D02/D05/D06/D08. |
| 14 | V23-M02: catálogo y detalle Marketplace | Búsqueda/filtros reales, categorías/subcategorías en móvil, lista/grid, paginación, galería, descargas y URLs directas. | G; M01. |
| 15 | V23-M03: gestión de productos | Mis productos; crear, editar, borrador, publicar y archivar/eliminar según regla; persistencia tras recarga y rechazo de edición ajena. | G; M01/M02. |
| 16 | V23-M04: contacto comercial y perfil | Request Information con destinatario/producto reales y estado verificable; Products según D08; no debilitar mensajería existente. | G; D06 + M03. |
| 17 | V23-13: PWA básica y revisión integrada | Manifest/iconos/metadatos reales; probar navegación, teclado, estados y tres roles. Entrega con matriz de regresión y evidencias. | M; sin afirmar offline/push. |

La propuesta de primera tanda es **V23-00 a V23-09**: cerrar lo ya hecho, Activity, compartir Events y experiencia móvil. Marketplace necesita un bloque independiente de datos y producto; no debe ocultarse dentro de una tarea de navegación. V23-10/11/12 pueden priorizarse antes si la gestión y los adjuntos son críticos para la siguiente demostración.

### Ampliaciones heredadas que siguen abiertas

Mantenerlas visibles en el backlog, aunque se decida no incluirlas en la primera tanda:

- **Academy como plataforma de aprendizaje:** constructor, lecciones/bloques, vídeos, quizzes, matrícula/progreso y certificados. Separar autoría, consumo y emisión de certificados.
- **ATS de candidatos:** nuevos estados y notas privadas; decidir correspondencia con los estados persistidos actuales.
- **Invitaciones por email** y publicación real de vídeo.
- **Favoritos y borrado de conversaciones:** definir alcance por participante, conservación y estados.
- **Experiencia/educación estructuradas, recomendaciones, completitud y analítica real del perfil.**
- **Settings S02 y siguientes:** cuenta, preferencias, privacidad, apariencia, suscripciones y facturación; no se cierran por adaptar el shell móvil.
- **Registro confirmado/pagos de eventos o cursos** y PWA avanzada, si se incluyen por decisión de producto.

## Matriz de validación para cada entrega

1. Diferenciar pantalla visible, acción UI, escritura persistida y disponibilidad en destino. Una demo HTML no acredita backend.
2. Profesional, empresa, centro y visitante; propietario frente a otro perfil. Los permisos deben mantenerse también ante URLs y peticiones directas.
3. Móvil 320/390, transición 760/768 y escritorio 1440 CSS. Medir controles y contenido dentro del viewport; evitar recortes ocultos por `overflow:clip`.
4. Teclado, foco, Escape, botones con nombre accesible, cierre/retorno y dispositivo real con teclado virtual para editor/chat.
5. Carga, vacío, error recuperable, texto largo y contenido retirado. Doble clic o fallo de red no generan éxito aparente ni duplicados silenciosos.
6. URL directa, recarga, atrás y regreso al listado con filtros/página conservados.
7. Compartir: origen visible, referencia correcta, permisos actuales y preview coherente después de retirar el original. Probar envíos únicamente con datos/cuentas de prueba autorizados.
8. Editar: conservar todos los campos y el ID; cancelar no escribe. No eliminar datos existentes porque v23 oculte un campo.
9. Marketplace: filtrar cambia resultados según atributos reales; crear añade producto; publicar/archivar controla visibilidad; almacenamiento y descarga funcionan de verdad.

## Referencias y punto de partida

- [HTML v23](../../prototype/weldoov23/weldoo-v23.html) y [changelog v23](../../prototype/weldoov23/changelog-v23.pdf).
- [HTML v21 disponible](../../prototype/weldoov21/weldoo-v21.html).
- [Plan v21](weldoo-v21-implementation-plan-es.md): histórico; este informe no modifica sus estados ni importa autorizaciones de ejecución anteriores.
- [Copy link](task-v21-home-share-copy-validation.md), [Repost](task-v21-home-repost-validation.md), [Send to contact](task-v21-home-send-contact-validation.md), [foto sin texto](task-v21-home-photo-only-validation.md).
- [Compartir Events actual](task-v21-e15-event-share-validation.md).
- [Último informe de producción consultado](release-v21-s01-r3-validation.md): registra promoción de r3 el 20/10/2026. No se ha auditado producción en vivo en esta revisión.
- Código principal: `components/app/`, `components/auth/`, `components/feed/`, `components/profile/`, `lib/activity/queries.ts`, `lib/profile/tabs.ts`, `lib/network/filters.ts`, `lib/events/program.ts`, `lib/academy/management-access.ts`, `app/settings/page.tsx`, `types/database.ts`.

SHA-256 de los originales revisados:

```text
v21 HTML: bef10467e38ab37a504b96ee705c1021fc41428b2d95b5b07edfec578ebe2ac6
v23 HTML: ec4f56b18b181aefd45ff3cbd3a00aec2bd301848fe575a58591e5f264b079d5
v23 PDF:  5f5c89440a82aa443f050a4db823d3e57e1c9c6e8ddabdc28ff31890999ce86d
```
