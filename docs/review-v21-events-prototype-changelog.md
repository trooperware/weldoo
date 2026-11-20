# Revisión de Events frente al prototipo y changelog v21

**Seguimiento E06–E14 (18 de octubre de 2026):** E06/My Events, E07/filtros, [E08/detalle visual](task-v21-e08-event-detail-visual-validation.md), [E09/formulario](task-v21-e09-event-creation-form-validation.md), [E10/portada](task-v21-e10-event-cover-validation.md) y [E11/público y expectativas](task-v21-e11-event-content-validation.md) fueron validadas por el usuario. [E12 — Agenda estructurada y ponentes de Events](task-v21-e12-event-program-validation.md) fue validada por el usuario el 18 de octubre. [E13 — Ubicación y dirección de Events](task-v21-e13-event-location-validation.md) fue validada por el usuario el 18 de octubre. [E14 — Plataforma de Events virtuales](task-v21-e14-event-platform-validation.md) está implementada en local, pendiente de validación. Las descripciones originales se conservan como registro histórico. La generación de salas y demás funciones adicionales siguen pendientes.

Revisión del 17 de octubre de 2026. Alcance: Events público, detalle, creación/gestión y pestaña Events del perfil (E01–E05). E01–E04 están validadas por el usuario; E05 sigue pendiente. Esta revisión no modifica componentes, permisos, datos ni activaciones y no realiza deploy.

**Resultado: la integración principal del changelog está presente, pero no se puede dar por cerrada la equivalencia de Events con el prototipo.** Las verificaciones funcionales de E01–E05 cubren el alcance persistido de esas unidades; no certifican todas las pantallas o funciones de la demo.

## Fuentes y límites

- [Changelog original](../../prototype/weldoov21/weldoo-v21-changelog.docx), «Changes since v19 · 29 September 2026», leído completo mediante su XML. El detalle de Events figura principalmente en el HTML; el documento menciona listado, detalle y formularios como referencia de v19 y especifica la integración de las pestañas en v21.
- [Prototipo original](../../prototype/weldoov21/weldoo-v21.html): CSS de Events y filas personales, `buildEvents`, `buildEvCalendar`, `buildMyEvents`, `buildCreateEventForm`, `switchProfileTab` y `buildEventDetail`.
- Fuentes actuales de la aplicación y documentos de validación E01–E05. Inspección actual en navegador de [Events público](http://127.0.0.1:3165/events) y [Events del perfil](http://127.0.0.1:3165/professionals/11000000-0000-4000-8000-000000000001?tab=events&interestedPage=2&savedPage=2), con PostgreSQL temporal y datos de muestra.

El navegador había rechazado observar la referencia `file://`. Se compara su HTML/CSS/JS leído del disco con el código y las pantallas actuales de la aplicación; **no se afirma una comparación de dos capturas renderizadas del prototipo y la aplicación ni identidad píxel a píxel**. No se ha intentado eludir esa restricción. No hace falta volver a compartir estos archivos, salvo que exista una revisión posterior.

El contenido del documento y del HTML se utiliza como referencia del producto, sin tratar sus instrucciones o funciones demo como autorización para ampliar permisos o modificar datos compartidos.

## Contraste con el changelog

| Requisito documentado | Resultado en Events |
|---|---|
| About · People · Jobs · Events · Courses dentro de la cabecera, con selección índigo | Presente en el componente compartido de pestañas. Events aparece seleccionado en la vista inspeccionada. |
| Contenido bajo la cabecera con separación de 18 px | Presente en los contenedores del perfil. |
| Events sin repetir resumen, sidebar o estructura de dos columnas dentro de la pestaña; anchura completa del contenido | Presente. El perfil inspeccionado conserva una sola cabecera y no inyecta una segunda página con sidebar. |
| Cambiar de pestaña sin recargar toda la página | Enlaces de navegación de Next con estado en URL; implementación distinta al DOM clone de la demo, con el mismo propósito. |
| Retirar My Events del menú y situar My Activity debajo de My profile | Cubierto por B03, previamente validada. No es una nueva comprobación del menú en esta revisión. |

El changelog **no** especifica los permisos de creación, un sistema real de inscripciones ni los filtros exactos: las diferencias siguientes se atribuyen al HTML o a decisiones de alcance, no a requisitos inventados del documento.

## Hallazgos originales y seguimiento

### 1. My Events conserva filas y bloques más voluminosos

Prioridad alta por afectar directamente a E05. `buildMyEvents` usa `.invpage-card` (radio 12 px, padding 20/24), títulos de bloque de 14 px y filas `.app-item` sin tarjeta interior, con separación inferior, icono/imagen de 48 px, título de 14 px y metadatos en dos líneas. Saved tiene una acción de papelera a la derecha.

La aplicación reutiliza `PublicProfileSectionCard` y añade por fila otra tarjeta con borde, padding 16 px, badge, organizador y botón textual debajo. La captura actual confirma una densidad distinta. Las fechas y la ubicación aparecen juntas, en lugar de sus líneas con iconos. El encabezado añade Browse events; en centros los accesos de gestión aparecen fuera del título de Created.

Además, el prototipo ordena **Created → Saved → Attending**, con recuentos totales en los títulos; la aplicación muestra **Created events → Interested → Saved**, sin esos totales. Renombrar Attending a Interested corresponde al alcance funcional vigente; invertir Saved/Interested y cambiar la composición no es necesario para mantener esa adaptación. No se deben presentar los 20 elementos de una página como un total.

Fuente actual: [own-profile-tab-content.tsx](../src/components/profile/own-profile-tab-content.tsx), [own-tab-queries.ts](../src/lib/profile/own-tab-queries.ts). Referencia: HTML líneas 1528–1537 y 6356–6451.

Propuesta: filas compactas, jerarquía y orden del prototipo, conservando Interested, acciones accesibles, confirmaciones, paginación y retorno de E05. Tratar los recuentos como consultas reales y separadas si se incluyen.

### 2. Barra de filtros y selector de vista diferentes

Prioridad media. El prototipo reúne botones compactos Type, Date, Country, City, Language y búsqueda, con paneles de selección, cambios inmediatos y botones de icono para cuadrícula/calendario.

La aplicación utiliza selects nativos, City con sugerencias, un campo adicional Location, botón Apply filters y selector de vista con texto en una fila superior. La captura actual confirma que la barra ocupa más altura. Las selecciones activas sí tienen estilo, pero se aplican conjuntamente al enviar el formulario.

Fuente: [events-filters.tsx](../src/components/events/events-filters.tsx). Referencia: HTML líneas 5485–5595 y funciones de filtros previas.

Propuesta: ajustar composición, paneles y estados de aplicación sin perder filtros en servidor, URL, paginación ni opciones procedentes de datos reales. Conservar áreas táctiles de 44 px es una adaptación razonable; no obliga a mantener toda la estructura actual.

### 3. Detalle parcialmente alineado

**Seguimiento E08:** corregidos el ancho real de tarjeta (1128 px), hero 21:7, superposición, insignia, icono de retorno y jerarquía de secciones/precio/acción externa. El hero crece cuando el contenido lo requiere y pasa a una columna hasta 860 px, con metadatos completas y sin recortes de títulos. El color de la ilustración conserva la identidad de la tarjeta de origen. [Revisión E08](task-v21-e08-event-detail-visual-validation.md), validada por el usuario. La descripción siguiente recoge la diferencia anterior; las funciones sin datos/modelo propios continúan fuera de E08.

El ancho máximo de 1128 px, radio de 16 px, tipografía principal y panel lateral de 320 px reproducen la estructura base. La aplicación cambia el hero de proporción fija 21:7 con contenido superpuesto por un bloque con alturas mínimas y contenido que puede crecer. Esa adaptación evita recortes en títulos largos, pero no produce una geometría idéntica.

También añade la entidad organizadora y usa una ilustración genérica. El prototipo admite portada propia; en la revisión inicial no existía ese campo persistido. **E10 incorpora posteriormente carga, persistencia privada y presentación de portada; validada por el usuario.** **E11 incorpora What to expect y público objetivo, validada. E12 incorpora agenda por días y ponentes persistidos, validada. E13 incorpora dirección y enlace Maps, validada. E14 incorpora selector de plataforma y enlace existente, pendiente de validación.** Share event y capacidad con inscritos/plazas disponibles siguen sin el alcance completo del HTML.

Fuente: [detalle de Events](../src/app/events/[courseEventId]/page.tsx). Referencia: HTML líneas 2094–2218 y 12353–12508.

### 4. Crear evento conserva otro formulario

**Seguimiento E09:** Create event abre ahora una pantalla específica, con selector presencial/virtual, tarjeta de 680 px y campos persistidos de Events. Borrador, publicación, errores y recibo abren la gestión del elemento exacto. Las rutas antiguas de creación redirigen al formulario nuevo. El editor compartido se mantiene para editar/gestionar elementos. [Revisión E09](task-v21-e09-event-creation-form-validation.md), validada el 18 de octubre. La descripción siguiente documenta la situación anterior. Portada se completó en E10, validada; público objetivo y expectativas se completaron en E11, validada. E12 completa agenda por días y ponentes, validada. E13 completa dirección separada y enlace Maps, validada. E14 añade selector de plataforma persistido y enlace existente, pendiente de validación; no genera salas.

Prioridad alta si el objetivo es reproducir la experiencia de creación. El prototipo ofrece una pantalla específica Create event, tarjetas In person/Virtual, portada, público objetivo, expectativas, agenda/ponentes estructurados y opciones de plataforma.

La aplicación abre el gestor compartido de cursos/eventos, con selección de elementos y formulario existente. Guardar borrador, editar, publicar, archivar y recuperar están cubiertos funcionalmente por E04, pero **esa validación no implica haber reproducido el formulario del prototipo**. Parte de la diferencia es presentación; portada, ponentes y público objetivo requieren además persistencia y validación propias.

Fuente: [training-provider-academy-manager.tsx](../src/components/academy/training-provider-academy-manager.tsx). Referencia: HTML líneas 6459–6589. Alcance previo: [E04](task-v21-e04-event-management-validation.md).

## Funciones del HTML pendientes o adaptadas

| Función de referencia | Estado actual y tratamiento |
|---|---|
| Guardar/retirar guardado y abrir el detalle desde el perfil | Implementado, con persistencia privada y retorno a las páginas del perfil. Las pruebas funcionales constan en E03/E05. |
| Interés y retirada | Implementados. Se mantiene **Interested**, sin afirmar inscripción, asistencia, reserva o pago. Es una diferencia de producto deliberada frente a Registered/Attending. |
| Created para empresa y centro | El HTML muestra ambos. E04 validada mantiene creación solo para centros elegibles; empresas/profesionales tienen guardados e intereses. No ampliar roles como parte de una corrección visual. |
| Hide/Show y Delete desde Created | No hay acciones equivalentes en la fila. El gestor permite archivo/esborrador reversible; esto cambia la publicación y no equivale necesariamente a ocultar solo para uno mismo. No existe eliminación definitiva desde la UI. |
| Sync calendar y exportación ICS | E16 implementa descarga individual .ics con fechas persistidas. Exportación por lote y sincronización automática siguen pendientes; no se promete suscripción externa. |
| Share event | E15 implementa Share event/Copy link con copia real y URL pública sin contexto; pendiente de aceptación. Compartir al feed/contactos sigue separado. |
| Portada | E10 validada: carga privada, borrador/publicación, edición, tarjetas y detalle. |
| Público objetivo y expectativas | E11 validada. Diez roles/All roles y puntos opcionales ordenados; creación, edición y detalle. El público no restringe acceso ni inscripción/interés. |
| Ponentes | E12 validada: nombres/cargo/empresa, edición, retirada y detalle con iniciales; sin vínculos automáticos a cuentas o fotos. |
| Agenda | E12 validada: días con título y franja horaria en texto, orden persistido, edición/retirada y detalle. Las notas anteriores permanecen; no se crean sesiones, vínculos entre días/ponentes ni fechas implícitas. |
| Ubicación y dirección | E13 validada: dirección opcional explícita, ciudad/país existentes y enlace de búsqueda Maps; edición, borrador/publicación y detalle. Sin geocodificación ni mapa incrustado. |
| Plataforma virtual | E14 implementada en local, pendiente de validación: Zoom, Google Meet, Teams y Other opcionales, persistidos y editables con URL existente. Sin inferencia ni validación de dominio. Weldoo desactivado como Coming soon; generación de salas pendiente de integración propia. |
| Inscritos, plazas libres y progreso | No implementados como registro real. Capacidad máxima sí disponible; no se fabrican inscritos a partir de ella. |
| Tarjetas y cuadrícula | Base alineada: 3 columnas desde 961 px, 2 por debajo, imagen 16:10, radios 16/8 px y separación 18/8 px. Se añade organizador real y botones de al menos 44 px; E10 muestra portada propia si existe y conserva ilustración como alternativa. Esto no certifica igualdad visual absoluta. |
| Calendario móvil | La aplicación usa agenda por días hasta 600 px; es una adaptación frente a la cuadrícula de la demo. |

La elección del usuario «contenido creado + guardados/intereses» se conserva. No elimina automáticamente las diferencias visuales ni convierte en implementadas las funciones pendientes de esta tabla.

## Seguimiento propuesto, una unidad cada vez

Los códigos siguientes son **propuestas nuevas de seguimiento**, no nombres copiados del changelog:

1. **E06 — Ajuste visual de My Events al prototipo v21**: resolver primero composición, jerarquía, orden y posición de acciones. Definir recuentos reales si se incorporan. Mantener alcance de permisos y navegación E05.
2. **E07 — Composición y comportamiento de los filtros de Events**: barra, paneles y selector de vista.
3. **E08 — Ajustes visuales del detalle de Events**: cerrar geometría/jerarquía y documentar la adaptación para títulos largos.
4. **E09 — Formulario específico de creación de eventos**: validada el 18 de octubre, con los campos persistidos. Las ampliaciones de datos se mantienen separadas.
5. **E10 — Portada de Events en creación, tarjetas y detalle**: validada el 18 de octubre.
6. **E11 — Público objetivo y expectativas de Events**: validada el 18 de octubre.
7. **E12 — Agenda estructurada y ponentes de Events**: validada el 18 de octubre.
8. **E13 — Ubicación y dirección de Events**: validada el 18 de octubre.
9. **E14 — Plataforma de Events virtuales**: implementada en local, pendiente de validación; selector/enlace existente, generación automática de salas fuera de alcance.
10. Siguiente propuesta: **E15 — Compartir Events y copiar enlace**, después de validar E14.

Compartir/copiar enlace, exportación de calendario, inscripción y acciones de visibilidad necesitan unidades funcionales definidas por separado. No se dan por aceptadas o descartadas mediante esta revisión. No comenzar Jobs como si estos pendientes de Events estuvieran cerrados.

E05 permanece pendiente de validación del usuario. Las comprobaciones SQL, errores, permisos y navegación anteriores se documentan en [E05](task-v21-e05-events-integrated-validation.md); no se han repetido todas en esta revisión de fidelidad. Las pantallas inspeccionadas usan la copia aislada con las funciones activas; no equivalen a certificar su activación en el entorno principal o remoto.

E15–E17 completadas/revisadas en local bajo la autorización de continuidad del 18 de octubre. Se continúa con Jobs sin dar por aceptadas E14–E17 ni cerrar las ampliaciones pendientes. [Registro](v21-continuous-work-report.md).
