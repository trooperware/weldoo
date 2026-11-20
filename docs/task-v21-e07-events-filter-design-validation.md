# V21 E07 — Composición y comportamiento de los filtros de Events

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario autorizó después E08 — Ajustes visuales del detalle de Events, en local.

No se ha realizado deploy, commit, push, migración remota ni escritura en datos compartidos. `.env.local` no cambia. La vista de revisión usa una copia aislada con E02 activada y PostgreSQL temporal, independiente de la muestra E06. La activación principal de Events discovery sigue pendiente.

## Referencia y alcance

Se corrige el segundo hallazgo de la [revisión de Events](review-v21-events-prototype-changelog.md). Referencia: `buildEvents`, `.jfd-btn/.jfd-panel/.jfd-option`, funciones `selectEvFilter`, `selectEvType`, `toggleEvDatePanel`, `applyEvFilters` y `setEvView` del [HTML v21](../../prototype/weldoov21/weldoo-v21.html), líneas 1333–1373 y 5198–5595.

El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) menciona las vistas de Events y su integración en Perfil; no especifica los filtros detallados. La referencia visual procede del HTML/CSS/JS leído del disco, junto con las pantallas actuales de la aplicación. No se ha eludido la restricción `file://` ni se certifica identidad píxel a píxel entre capturas de ambos productos. Los archivos de referencia no se tratan como autorización para ampliar roles o modificar datos.

## Composición

- Type, Date, Country, City, Language y búsqueda agrupados en una barra, sin encabezado visible separado ni botón Apply filters. Se conserva un h1 Events accesible.
- Botones de filtro en forma de píldora: texto de 12,5 px, borde de 1,5 px, flecha y estado índigo. Seleccionar una opción cambia la etiqueta y conserva el estilo activo al abrir o cerrar otros filtros. Abrir un panel también tiene indicación visual, independiente de la selección.
- Paneles con borde, radio 12 px, sombra, opciones con marca de selección y Clear individual. Las opciones vienen de metadatos publicados, sin copiar países/idiomas demo ni exponer borradores.
- Date mantiene From/To y el indicador activo. City permite buscar en las opciones, escribir una ciudad que no figure en la lista y acceder a Location (optional). Se conserva la comparación de ciudad sin distinción de mayúsculas y no se duplican opciones equivalentes por su capitalización.
- Location deja de ocupar un campo permanente en la barra. Si está aplicada, aparece una acción secundaria para retirarla; los enlaces previos siguen funcionando. Topic también se conserva y puede retirarse por separado. Clear filters elimina el conjunto, manteniendo vista/mes.
- Grid view y Calendar view usan iconos a la derecha con nombre accesible y estado actual índigo. Create event queda junto al selector de vista, solo para los centros que ya podían crear en E04.
- Las áreas de interacción son de al menos 44 px de alto, aunque el prototipo usa controles de 32 px. En móvil, los grupos se distribuyen en filas completas para que Create event no reduzca las etiquetas ni la búsqueda.

Los paneles de escritorio se ajustan horizontalmente al espacio visible. Hasta 600 px inclusive se presentan bajo la cabecera real, con márgenes de 16 px y altura limitada al espacio disponible sobre la navegación inferior. Se ha corregido expresamente el límite de 600/601 px; los paneles no quedan sin posición en ese punto.

## Comportamiento y continuidad

- Elegir o limpiar Type/Country/City/Language aplica inmediatamente la combinación en servidor y vuelve a página 1. No filtra únicamente las 12 tarjetas ya cargadas.
- Búsqueda y Location se aplican tras 350 ms sin cambios; Enter confirma la búsqueda. No se requiere un botón adicional. Una selección durante esa pausa incluye también el texto más reciente.
- Cambiar fechas aplica el rango sin cerrar el panel ni perder el campo enfocado. Fechas inválidas o From posterior a To muestran un aviso y conservan los resultados/URL anteriores hasta corregir o limpiar el rango. Se mantiene UTC y la semántica de solapamiento de E02.
- Solo hay un panel de filtros abierto. Seleccionar cierra y devuelve el foco al botón; Escape cierra, y hacer clic o mover el foco fuera también descarta el panel. Flechas, Home y End recorren opciones; City dispone de búsqueda por teclado.
- Al cambiar filtros, la página conserva el componente de controles dentro de Suspense: una respuesta no vuelve a crear el campo de búsqueda. Se protege el borrador más reciente frente a respuestas anteriores y se anuncia Updating events mientras navega.
- Back/Forward sincroniza los controles con la URL aplicada. Una búsqueda aplazada se cancela al seguir enlaces de paginación, mes, detalle o gestión, evitando que una tarea pendiente sustituya esa navegación. La búsqueda de texto usa replace para no añadir una entrada por cada pausa; las selecciones discretas usan push.
- Cambiar entre cuadrícula/calendario conserva filtros y mes y restablece la página. El detalle y su Back to Events mantienen el contexto completo. Meses, consultas, permisos y migraciones de E02–E06 no se reescriben.

El calendario, las tarjetas, My Events, la estructura del detalle y el formulario de creación conservan su alcance anterior. No se añaden inscripción, sincronización externa ni permisos de empresa.

## Verificación

**Navegador sobre datos temporales:**

- País España + idioma English + ciudad Girona se conservan al combinarse; cambiar desde página 2 restablece página 1. Selecciones activas siguen índigo al abrir otro panel.
- From 31/10/2026 y To 01/11/2026 se envían y muestran como rango activo. Un From de 2027 con To de 2026 produce un aviso y no reemplaza la URL válida anterior; corregirlo recupera la navegación.
- Búsqueda European, calendario de octubre → noviembre, detalle y Back to Events conservan consulta, rango, país, ciudad, idioma, vista y mes. Cambiar país y volver mediante el historial restaura las etiquetas y la búsqueda.
- Respuestas ralentizadas: escribir Remote, sustituirlo por European y elegir English entrega European + English. Escribir dos búsquedas consecutivas conserva el último texto y el foco/cursor tras la respuesta; se comprueba European Welding Forum con el cursor en posición 22.
- Cancelación de búsqueda aplazada al ir a Next page; resultado de 45 eventos, página 2 y búsqueda vacía. Acceso estable a Create event con búsqueda pendiente y retorno al conjunto aplicado comprobados.
- Ciudad escrita como girona selecciona una sola opción Girona; Location Girona se conserva al elegir ciudad y puede retirarse sin borrar la ciudad. Clear filters recupera el conjunto. Virtual muestra 12 eventos de muestra y todas sus tarjetas son virtuales.
- Centro con Create event; empresa, profesional y visitante sin ese acceso. No se crean ni modifican eventos durante E07.
- Profesional con los cinco paneles a 320, 390, 600, 601, 768, 960 y 1280 px. Sin desbordamiento; paneles dentro de los límites. Centro en las mismas anchuras con etiquetas completas y botones de 44 px; búsqueda y creación no se superponen.

**Regresión y compilación:**

- `scripts/test-v21-events-discovery-sql.cjs`: consultas y endpoints reales sobre PostgreSQL/RLS; 1205 resultados, combinación antes de paginar, cuatro tipos de espectador, facetas publicadas, fechas/límites, cadenas literales, parámetros repetidos/inválidos, estados de error y permisos del centro. Correcto.
- `scripts/test-v21-events-integrated-sql.cjs`: continuidad de My Events/detalle/gestor, privacidad, recuentos, páginas vacías y retirada/restauración. Correcto.
- Lint sin avisos, TypeScript y build de producción correctos. No hay rutas de revisión en el build principal.

Estas comprobaciones no certifican PostgREST remoto, un teléfono físico ni carga a escala. No se ha activado la migración 0022 en un destino remoto. Los datos de muestra y el modo de carga normal quedan preparados para revisar la interfaz; el código principal no copia los transportes ni la barra temporal de pruebas.

## Validación del usuario

[Abrir E07](http://127.0.0.1:3169/events?country=ES&language=en&month=2026-10).

1. Revisar la barra y abrir Type, Date, Country, City y Language; combinar y limpiar selecciones.
2. Escribir una búsqueda, alternar cuadrícula/calendario, abrir un evento y volver.
3. Revisar en móvil y, como School sample, comprobar Create event en su fila de acciones.
4. E07 validada; E08 fue autorizada a continuación, en local.

Evidencias y copia de preparación en `../.tmp/reviews/2026-10-17-v21-e07/`; capturas `weldoo-v21-e07-*.png` en el directorio de evidencias de esta conversación.
