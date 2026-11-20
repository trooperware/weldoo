# V21 E12 — Agenda estructurada y ponentes de Events

Estado: **validada por el usuario el 18 de octubre de 2026**, con «E12 validada, endavant amb E13». E05 y las confirmaciones históricas N02/N05 mantienen su estado. E13 autorizada en local, con seguimiento en su [validación](task-v21-e13-event-location-validation.md).

## Referencia y alcance

[Prototipo v21](../../prototype/weldoov21/weldoo-v21.html): `buildCreateEventForm`/`richFields`, `addEvAgendaDay`, `addEvSpeaker`, `updateSpInitial`, `buildEventDetail`, `.evd-agenda-*` y `.evd-speaker-*` (principalmente 6548–6558, 6607–6649 y 12348–12440). El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) se ha releído: referencia formularios/listados/detalle de Events y su integración en pestañas, sin especificar estos límites o un modelo de sesiones. El HTML de creación ofrece título/franja por día y nombre/cargo/empresa por ponente; su envío demo dejaba esas listas vacías. E12 les da persistencia real.

Se compara la fuente original con la aplicación renderizada. Se conserva la restricción previa de observación `file://`, sin afirmar igualdad píxel a píxel entre dos capturas renderizadas. HTML y documentos son referencias, no autorización para ampliar roles, crear salas o escribir datos compartidos.

## Comportamiento y diseño

- Agenda opcional por días, con cabecera lavanda, número índigo, título editable y franja horaria. Añadir, editar y retirar filas; renumeración visual sin perder los valores de las filas restantes. Se conserva el orden de la lista.
- Ponentes opcionales con iniciales, nombre y cargo/empresa en dos campos, más añadir/retirar. Las iniciales se actualizan desde el nombre; en el detalle se muestran tarjetas con avatar de iniciales, nombre y texto secundario. No se vinculan cuentas, fotos o cualificaciones.
- Controles compartidos en creación y gestión del evento propio. Funcionan para presencial y virtual; cambiar modalidad conserva el programa. Envío y carga de portada bloquean los controles mediante el fieldset existente.
- Hasta **14 días**: título obligatorio de 1–180 caracteres y franja opcional de hasta 80. Hasta **24 ponentes**: nombre obligatorio de 1–120 caracteres y cargo/empresa opcional de hasta 180. Son límites de implementación. Una fila añadida incompleta también debe corregirse o retirarse al guardar borrador; no se descarta silenciosamente.
- Resumen y error de campo identifican el número de día/ponente. Las listas son objetos JSON estrictos; servidor y SQL rechazan tipos, claves adicionales y límites inválidos. React presenta el contenido como texto, incluido HTML literal.
- La franja es **texto de presentación**, como en la referencia: se recomienda UTC, pero no se convierte en timestamps ni valida un intervalo cronológico. Un día no implica una fecha, sesión o vínculo con un ponente. Las fechas generales del evento conservan la validación UTC anterior.
- Detalle con días numerados y franja debajo del título, y ponentes en el mismo orden guardado. Las listas vacías mantienen los estados No agenda / No speakers listed yet. Botones y campos de al menos 44 px, nombres accesibles y ajuste de texto en móvil.

## Compatibilidad y datos

La migración **0026_event_agenda_speakers.sql** añade `agenda_days` y `speakers` JSONB NOT NULL, ambos con `[]` inicial. Un helper puro e inmutable y tres restricciones verifican forma, claves, strings, espacios, longitudes, cantidad y contenido exclusivo de `sector_event`. No cambian RLS, organizador, creador ni permisos.

El texto `agenda` anterior se conserva sin conversión automática. En gestión de un evento que lo tenga sigue disponible como Existing agenda notes. El detalle presenta días estructurados y, si también hay texto anterior, un bloque Agenda notes; con solo texto, conserva la lista anterior. Omitir `agenda` en una edición conserva su valor; enviar texto vacío lo retira explícitamente. Los clientes anteriores que omiten listas estructuradas también las conservan; enviar `[]` las vacía.

Los endpoints mantienen autorización de centro activo, onboarding/entidad propios, cambio de sesión, cuerpo estricto, estado esperado y RLS. La creación conserva su UUID idempotente y no sobrescribe un evento ya confirmado. La escritura del programa forma parte de la misma mutación del evento. Convertir a curso exige retirar primero el contenido específico; no se elimina implícitamente.

**WELDOO_EVENT_PROGRAM_V21_ENABLED=false** se añade solo a `.env.example`; `.env.local` permanece. Es independiente de discovery/portada/público. El flag apagado omite las columnas nuevas en consultas y escrituras. Activado, se leen en las consultas existentes por ID/propietario; no se añade un RPC, consulta por fila, índice de búsqueda ni campos al listado público. Academy/cursos conservan sus lecturas genéricas anteriores.

Gestión requiere 0023; se ha probado 0026 independientemente de 0022/0024/0025. Solo se ha migrado PostgreSQL desechable. El destino real requiere revisar su secuencia autorizada, ejecutar `src/db/checks/0026_event_program_preflight.sql` y validar Supabase/PostgREST real antes de activar el flag. No se certifica ese transporte remoto con el adaptador local.

## Comprobaciones

- **`scripts/test-v21-event-program-sql.cjs`: correcto**, con endpoints/validadores/queries y PostgreSQL/RLS reales. Autorización/sesión, objetos/listas estrictos, vacíos/tipos/claves/límites, mensajes con número de fila, orden y trim, HTML/Unicode como texto, borrador privado, lectura pública, edición ajena denegada por API y SQL, publicación/archivo, eliminación explícita, omisiones y notas antiguas conservadas, reintento idempotente, errores, flag apagado y preflight. Segunda base: 0026 sin 0022/0024/0025.
- Regresiones **correctas**: `test-v21-event-creation-sql.cjs`, `test-v21-event-management-sql.cjs`, `test-v21-event-content-sql.cjs`, `test-v21-event-detail-actions-sql.cjs` y `test-v21-events-integrated-sql.cjs`. El lector de árbol de la prueba de detalle ahora expande las dos nuevas secciones puras; mantiene sus comprobaciones de agenda anterior y estados vacíos.
- Navegador: error Day 2 / Speaker 2 al guardar filas vacías; corrección, adición y retirada de filas intermedias, renumeración con valores conservados, cambio de modalidad y guardado de dos días/dos ponentes como borrador. El gestor recupera los cuatro registros exactos.
- Navegador: error de gestión simulado conserva los cambios de franja y cargo; reintento, recarga y persistencia confirmados. Retirar el segundo día/ponente y guardar deja una fila de cada tras recargar. Restaurados y publicados; detalle y visitante muestran el programa real.
- Formulario con títulos/nombres/cargos largos a **320, 390, 480, 600, 860, 960, 961 y 1280 px** sin desbordamientos y con controles dentro del marco y altura ≥44 px. Añadir día mediante Space. Detalle a **320, 390, 600, 860, 961 y 1280 px**, filas dentro del marco y sin desbordamiento. Capturas de escritorio/móvil; sin dispositivo físico.
- **Lint, TypeScript, build de producción (56 páginas) y `git diff --check`: correctos**. Fuentes de ejecución modificadas idénticas a la copia de revisión; pestaña final sin errores/avisos de consola.

Incidencia de entorno resuelta: el disco se quedó sin espacio durante una compilación/revisión. Se detuvo solo la vista E12, se retiraron cachés regenerables de compilación (principal y copia E12) y se reinició la vista con la misma base temporal intacta. Después pasó el build completo y se retomó la revisión desde el borrador conservado. No se eliminaron fuentes, datos de usuario ni evidencias.

## Validación del usuario

[Crear evento](http://127.0.0.1:3179/events/create), como School sample. [Ver el ejemplo publicado](http://127.0.0.1:3179/events/facce8c8-c271-41de-883e-fd435c69ce9e?returnTo=%2Fevents%3Fmonth%3D2026-10).

1. Añadir días con título/franja y ponentes con nombre/cargo/empresa; corregir y retirar filas.
2. Guardar borrador y abrir Manage event; comprobar los datos y publicar.
3. Revisar agenda y ponentes en el detalle y en móvil. E12 validada; E13 autorizada en local.

Copia `/private/tmp/weldoo-e12-review`, aplicación 127.0.0.1:3179 y backend PostgreSQL desechable 127.0.0.1:3178. Un evento creado en esta base durante la revisión; el formulario usado solo para capturas se descartó con el diálogo del producto. El ejemplo desaparece al reiniciar/resetear la base. No se copian archivos de entorno, no hay escrituras compartidas, notificaciones externas, dependencias nuevas, deploy, commit, push ni migración remota.

Evidencias en el directorio de esta conversación: `weldoo-v21-e12-form-desktop.jpg`, `weldoo-v21-e12-form-mobile.jpg`, `weldoo-v21-e12-detail-desktop.jpg`, `weldoo-v21-e12-detail-mobile.jpg` y `weldoo-v21-e12-browser-results.json`. Fuentes, preparación, comprobaciones y hashes: `../.tmp/reviews/2026-10-18-v21-e12/`.
