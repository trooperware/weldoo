# V21 E10 — Portada de Events en creación, tarjetas y detalle

Estado: **validada por el usuario el 18 de octubre de 2026**, con «E10 validada, endavant amb E11». E09 se considera validada y E10 autorizada por «adelante» tras su entrega y propuesta, el 18 de octubre de 2026. E05 y los pendientes históricos N02/N05 mantienen su estado. E11 autorizada en local y registrada en su [validación](task-v21-e11-event-content-validation.md).

## Referencia y alcance

Se usa el [prototipo v21](../../prototype/weldoov21/weldoo-v21.html), `buildCreateEventForm`, `.ev-img-upload`, `.ev-img-preview`, tarjetas y `buildEventDetail`, y el [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx). El detalle de la portada procede del HTML; el changelog contextualiza Events y su integración en perfiles. Las fuentes son referencias de diseño, no autorización para cambiar roles o datos compartidos.

La referencia se inspeccionó desde sus fuentes. Se conserva la restricción previa de observación de `file://`: no se afirma igualdad píxel a píxel entre dos pantallas renderizadas. La aplicación sí se ha probado renderizada con datos desechables.

## Comportamiento

- Portada opcional, antes del título, con zona de 160 px, borde discontinuo, vista previa `object-cover` y recomendación 1200 × 630 px. Selección mediante botón accesible y selector nativo; JPG, PNG o WebP de hasta 3 MiB.
- Carga real, sustitución y retirada con confirmación Weldoo. El cambio de asociación se aplica al guardar el evento. El gestor existente permite editar la portada del elemento propio exacto.
- La portada persiste en borrador y publicado, se muestra en las tarjetas 16:10 y en el hero adaptable 21:7 del detalle. Si falta o falla la imagen, se conserva la ilustración de Weldoo, incluyendo fallos ya registrados en caché del navegador.
- Durante una carga se bloquean envío y cambios que podrían perder la selección. Un error conserva texto y portada anterior; se permite reintentar o elegir explícitamente Continue without cover / Keep previous cover. No se guarda silenciosamente tras un fallo de carga.
- Se mantienen fechas UTC, permisos, retorno contextual, idempotencia de creación, guardados e interés. Academy/cursos no adquieren portada de Events. Los clientes anteriores que omiten el campo conservan una portada ya guardada.

## Almacenamiento y permisos

Nuevo `POST /api/events/covers`, limitado al centro activo, con onboarding y entidad propios; comprueba cambio de sesión mediante `X-Weldoo-Viewer`. Solo acepta un archivo y rechaza campos adicionales. El servidor decodifica los bytes con Sharp 0.35.5, verifica correspondencia de formato/MIME, imagen fija, máximo 40 MP y 12000 px por lado. Autoorienta, reduce dentro de 1600 × 1600 sin ampliar, elimina metadatos y genera WebP. Sharp, ya presente transitivamente, se declara ahora como dependencia directa exacta.

La migración **0024** añade `cover_path`, restricción de formato/tipo, índice parcial, bucket privado `event-covers` y políticas de Storage. Requiere 0023; funciona con o sin 0022. Cada carga usa `<perfil-creador UUID>/<archivo UUID>.webp`, sin sobreescritura. El trigger verifica que el objeto exista y pertenezca al creador del evento. No se amplían los permisos de gestión de eventos.

El propietario elegible puede leer sus vistas previas privadas; otros usuarios y visitantes solo leen una portada vinculada a un evento publicado. No hay política UPDATE de objetos. La retirada/cambio de imagen no permite borrar un objeto todavía vinculado. Las comprobaciones API se acompañan de RLS y trigger de base de datos.

El GET `/api/events/covers/[ownerId]/[assetName]` descarga mediante la sesión actual y Storage RLS, sin clave de servicio ni URL pública. Devuelve `image/webp`, `nosniff` y `Cache-Control: private, no-store`; el archivo/borrador deja de ser descargable públicamente en nuevas solicitudes. Una imagen ya descargada por un visitante no puede revocarse retroactivamente.

El RPC de E02 no cambia: una consulta adicional acotada a los ≤12 IDs de la página recupera las rutas de portada. Si falla esa consulta, los eventos siguen apareciendo con ilustración. No hay una consulta por tarjeta.

Diseño contrastado con la documentación oficial de [acceso a Storage](https://supabase.com/docs/guides/storage/security/access-control) y [descargas](https://supabase.com/docs/guides/storage/serving/downloads).

**Límite operativo:** las imágenes cargadas pero no vinculadas quedan privadas; no hay purga automática ni UI de eliminación definitiva en E10. Retención/limpieza requiere un seguimiento operativo separado.

## Activación

`WELDOO_EVENT_COVERS_V21_ENABLED=false` se añade únicamente a `.env.example`. `.env.local` no se modifica. El flag es independiente de discovery. Con el flag apagado no se solicitan las columnas nuevas y se conserva la experiencia anterior.

Solo se ha aplicado 0024 a PostgreSQL desechable. Antes de activar en un destino real: revisar historial y políticas Storage existentes que puedan solaparse, aplicar la secuencia autorizada, ejecutar `src/db/checks/0024_event_covers_preflight.sql` y comprobar subida/descarga real de Supabase, sesión y visibilidad de borrador/publicado/archivado. No se certifica el transporte HTTP remoto de Supabase mediante la prueba local.

## Comprobaciones completadas

- `scripts/test-v21-event-covers-sql.cjs`: endpoints reales, decodificación Sharp y PostgreSQL/RLS. Roles, sesión, cuerpo, bytes/formato/tamaño/dimensiones, normalización y metadatos; vista previa privada; borrador privado y publicado visible como visitante; retirada de acceso al archivar; objetos inmutables/vinculados protegidos; rutas ajenas/inexistentes rechazadas; guardar/retirar asociación; omisión del campo conserva asociación; una consulta acotada y alternativa tras error; flag apagado y preflight completo. También 0024 y listado antiguo sin 0022. **Correcto**.
- `scripts/test-v21-event-creation-sql.cjs`, `scripts/test-v21-event-management-sql.cjs` y `scripts/test-v21-events-integrated-sql.cjs`: **correctos**, incluidos creación idempotente, permisos, cambios de estado y continuidad anterior.
- Navegador: carga real desde el selector nativo; borrador → gestión exacta → sustitución → guardar/recargar → retirar con confirmación → guardar/recargar → volver a cargar/publicar → detalle y tarjeta. La imagen publicada también se descarga como visitante.
- Error de subida simulado con título conservado y reintento correcto. Archivo con bytes inválidos: envío bloqueado hasta elegir continuar sin portada y borrador guardado después. Imagen no decodificable: ilustración alternativa visible.
- Formulario a 320, 390, 600, 860, 961 y 1280 px; tarjetas a 320, 390, 960, 961 y 1280 px; detalle a 320, 390, 860 y 1280 px. Sin desbordamiento horizontal y con imágenes dentro de su marco. Se conserva el crecimiento del hero para el título en anchos pequeños.
- Lint, TypeScript y build de producción: **correctos** (56 páginas, nuevas rutas API incluidas). Revisión final de consola limpia en la pestaña entregada. Sin teléfono físico ni servicio Supabase remoto en estas pruebas.

La prueba usa PostgreSQL real para tablas/RLS/Storage metadata y un adaptador local de bytes para el SDK Storage. No es una prueba del servicio HTTP Supabase. No se generan notificaciones externas.

## Validación del usuario

- [Crear evento con portada](http://127.0.0.1:3175/events/create), como School sample.
- [Tarjeta de ejemplo con portada](http://127.0.0.1:3175/events?q=European).
- [Detalle publicado en la prueba](http://127.0.0.1:3175/events/cc687b4f-08d2-4a32-adf6-f44f102e5259?returnTo=%2Fevents%3Fmonth%3D2026-10).

Probar una imagen propia de muestra, guardar borrador, abrir Manage event, sustituir/retirar y guardar. Revisar tarjeta/detalle después de publicar. E10 validada; E11 autorizada en local.

Copia aislada `/private/tmp/weldoo-e10-review`; aplicación 127.0.0.1:3175 y backend desechable 127.0.0.1:3174. No copia archivos de entorno. No hay deploy, commit, push, migración remota ni escrituras en datos compartidos.

Evidencias en el directorio de esta conversación: `weldoo-v21-e10-cover-form-desktop.jpg`, `weldoo-v21-e10-cover-detail-desktop.jpg`, `weldoo-v21-e10-cover-detail-mobile.jpg`, `weldoo-v21-e10-cover-grid-desktop.jpg` y `weldoo-v21-e10-browser-results.json`. Archivo de fuentes, preparación, checks y hashes: `../.tmp/reviews/2026-10-18-v21-e10/`.
