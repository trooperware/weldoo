# V21 E14 — Plataforma de Events virtuales

Estado: **implementada y revisada en local; pendiente de validación del usuario**. E13 validada y E14 autorizada expresamente el 18 de octubre de 2026. E05 y los pendientes históricos N02/N05 mantienen su estado. Siguiente propuesta, sin ejecutar: **E15 — Compartir Events y copiar enlace**, después de validar E14.

## Referencia y alcance

[Prototipo v21](../../prototype/weldoov21/weldoo-v21.html): `.platform-options`/`.platform-chip` (1476–1479), formulario virtual (6571–6584), `selectEventPlatform` (6711–6723). Incluye Weldoo/Zoom/Google Meet/Teams/Other y, para Weldoo, una supuesta sala auto-generada de Jitsi en la demo. El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) se ha releído: referencia formularios, listado, detalle y pestañas de Events, sin definir una integración de videoconferencia. Fuentes como referencia, no como autorización para contratar servicios o publicar enlaces en terceros.

La unidad concretada cubre selector y enlace existente, como se propuso en E13. **Weldoo · Coming soon** aparece desactivado y con explicación: no hay servicio de generación de salas disponible. No se fabrica una sala a partir del título ni se llama a Jitsi, Zoom, Meet o Teams. No se integra acceso, registro, moderación, permisos de proveedor ni videoconferencia incrustada.

Se compara la fuente original con la aplicación renderizada, manteniendo la restricción anterior de observación `file://`. No se afirma igualdad píxel a píxel entre dos capturas renderizadas.

## Comportamiento

- Selector compartido de chips Platform opcional: Zoom, Google Meet, Teams y Other. Selección índigo/blanco, estado `aria-pressed`, teclado y controles de al menos 44 px. Clear platform retira solo la plataforma, conservando la URL. No se selecciona automáticamente al escribir una URL ni en eventos antiguos.
- En creación se muestra para Virtual junto a Meeting URL; en el gestor, cuando Location es Online o hay Online URL. Plataforma y URL se guardan con el mismo evento. Cambiar modalidad y volver antes de guardar conserva el borrador visual; guardar presencial retira la plataforma persistida. Tras recargar no reaparece.
- Borrador permite elegir plataforma sin URL. Publicación con plataforma exige Meeting URL válida; se comprueba en creación, edición, publicación por estado y en SQL. Un cliente de edición anterior que omite la plataforma conserva su valor y también recibe error de campo si intenta publicar sin su enlace requerido. Los enlaces virtuales antiguos sin plataforma mantienen su comportamiento.
- Catálogo estricto y trim; Weldoo no es un valor persistible mientras no exista integración. Plataforma solo para `sector_event` virtual; en cursos se rechaza. URLs mantienen http/https, límite de 500 caracteres, sin credenciales embebidas; con plataforma tampoco admiten espacios/saltos de línea. Son límites de implementación. El selector describe el servicio indicado por el organizador, **no verifica el dominio ni la existencia o acceso de la reunión**.
- El detalle virtual publicado muestra Platform y cambia el texto de acceso a Open Zoom/Google Meet/Teams event link. Other o plataforma vacía conservan Open online event link. El enlace sigue siendo el guardado, con nueva pestaña y `noopener noreferrer`; no se abre automáticamente. Misma visibilidad pública de la URL existente, sin crear inscripciones ni inferir asistencia.
- Presencial no muestra plataforma; cabeceras, tarjetas, búsqueda, filtros y pestañas conservan su presentación anterior. Sin URL de videoconferencia ni publicación automática a proveedores externos durante las pruebas.

## Datos y compatibilidad

Migración **0028_event_platform.sql**: columna nullable y restricción de catálogo, tipo/modalidad, URL requerida al publicar y forma/longitud básica de URL asociada. No backfill, RLS, permisos, índices, RPC ni consultas adicionales por fila. Se incluye condicionalmente en lecturas existentes por ID/propietario; Academy genérico y discovery no necesitan el nuevo campo.

**WELDOO_EVENT_PLATFORM_V21_ENABLED=false** solo en `.env.example`; `.env.local` intacto. Con flag apagado se omite la columna en consultas/escrituras. Encendido, una edición virtual que omite el campo lo conserva; vacío explícito lo retira; conversión a presencial lo borra incluso con cliente antiguo. La consulta existente de edición incorpora el valor para validar la plataforma conservada antes de publicar, sin otra lectura. Autorización por centro activo/onboarding/propietario, sesión, estado esperado, UUID idempotente y RLS permanecen.

Gestión requiere 0023; la migración es independiente de 0022/0024/0025/0026/0027. Solo PostgreSQL local desechable ha sido migrado. Antes de activar en destino: secuencia autorizada, `src/db/checks/0028_event_platform_preflight.sql`, Supabase/PostgREST real con propietario/ajeno/visitante y borrador/publicación/archivo, retirada y conversiones. El adaptador local no certifica el transporte remoto. En rollback, SQL sigue impidiendo una conversión física o publicación sin URL de una fila con plataforma; retirar esa plataforma mediante la versión habilitada antes de esas operaciones si procede.

## Comprobaciones

- **`scripts/test-v21-event-platform-sql.cjs`: correcto**. Endpoints, validadores, queries y PostgreSQL/RLS reales: catálogo, trim/tipos/cuerpo repetido, URLs, permisos/sesión, centro ajeno, borrador privado, publicación por formulario/estado, cuatro plataformas, conservación por omisión, retirada explícita sin perder URL, conversión presencial, detalle/enlace, UUID repetido sin sobrescribir, archivo, error recuperable, flag apagado y preflight. Segunda base sin 0022/0024/0025/0026/0027. El adaptador devuelve columnas completas; la omisión de columnas en consultas se verifica además por registro de selección, sin certificar PostgREST.
- Regresiones **correctas**: creación E09, gestión E04, ubicación E13, detalle/acciones E03 y continuidad E05. `test-v21-event-creation-sql.cjs`, `test-v21-event-management-sql.cjs`, `test-v21-event-location-sql.cjs`, `test-v21-event-detail-actions-sql.cjs`, `test-v21-events-integrated-sql.cjs`.
- Navegador: publicar sin Meeting URL muestra error; cambio de modalidad con selección conservada; borrador sin enlace recupera Google Meet en gestor; seleccionar Teams mediante Space, añadir URL, guardar/recargar; retirar plataforma conserva URL. Cambio a presencial guardado y recargado retira plataforma; volver a virtual la muestra sin selección. Error de escritura simulado conserva Google Meet/URL, reintento y recarga correctos.
- Detalle publicado y acceso visitante muestran Google Meet y el enlace exacto guardado, sin abrirlo. Formulario a **320, 390, 480, 600, 860, 960, 961 y 1280 px** sin desbordamiento, chips y URL dentro del marco y altura ≥44 px. Detalle a **320, 390, 600, 860, 961 y 1280 px**, sin desbordamiento y enlace de 44 px. Capturas de escritorio/móvil; emulación de navegador, sin dispositivo físico.
- **Lint, TypeScript, build de producción (56 páginas) y `git diff --check`: correctos**. Fuentes ejecutables modificadas idénticas a la copia de revisión; detalle final sin errores/avisos de consola.

## Validación del usuario

[Crear evento](http://127.0.0.1:3183/events/create), como School sample. [Ejemplo publicado](http://127.0.0.1:3183/events/d9163d44-1e57-41c4-aee5-71fab8692ed1?returnTo=%2Fevents%3Fmonth%3D2026-10). Seleccionar Virtual y una plataforma; probar Clear platform y cambio de modalidad. Borrador admite añadir el enlace más tarde. En el gestor, revisar la plataforma guardada, cambiarla y publicar con URL válida. Revisar el detalle en escritorio/móvil. Validar E14 antes de iniciar E15.

Copia `/private/tmp/weldoo-e14-review`, aplicación 127.0.0.1:3183 y backend PostgreSQL desechable 127.0.0.1:3182. Un evento creado durante la revisión; desaparece al reiniciar/resetear la base. Sin archivos de entorno copiados, dependencias nuevas, escrituras compartidas, notificaciones externas, deploy, commit, push ni migración remota.

Evidencias en el directorio de esta conversación: `weldoo-v21-e14-form-desktop.jpg`, `weldoo-v21-e14-form-mobile.jpg`, `weldoo-v21-e14-detail-desktop.jpg`, `weldoo-v21-e14-detail-mobile.jpg` y `weldoo-v21-e14-browser-results.json`. Fuentes, preparación, comprobaciones y hashes: `../.tmp/reviews/2026-10-18-v21-e14/`.

Autorización posterior del 18 de octubre: continuar las tareas locales sin esperar validación entre unidades. E14 sigue pendiente de aceptación; ya no bloquea la ejecución de E15 y siguientes. [Registro](v21-continuous-work-report.md).
