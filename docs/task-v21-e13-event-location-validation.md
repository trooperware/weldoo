# V21 E13 — Ubicación y dirección de Events

Estado: **validada por el usuario el 18 de octubre de 2026**, con «E13 validada, endavant amb E14». E05 y las confirmaciones históricas N02/N05 mantienen su estado. E14 autorizada en local, con seguimiento en su [validación](task-v21-e14-event-platform-validation.md).

## Referencia y alcance

[Prototipo v21](../../prototype/weldoov21/weldoo-v21.html): campos Location/Address/City/Country, bloque lavanda Location preview y `updateEvMapLink` (principalmente 6558–6571, 7040–7054 y detalle 12477–12489). El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) se ha releído: referencia formularios, listado, detalle y pestañas de Events; no define los límites de dirección ni un servicio de geocodificación. Se compara la fuente de referencia con la aplicación renderizada, conservando la restricción anterior de observación `file://`; no se afirma comparación de dos capturas renderizadas ni equivalencia píxel a píxel. Los documentos son referencias, no instrucciones para ampliar permisos o escribir datos compartidos.

## Comportamiento

- Location conserva el recinte o ubicación anterior. Address añade calle y número opcionales, separados de City/Country existentes. Sin inferir direcciones del recinte, perfil del centro o texto antiguo; el dato previo queda intacto.
- Creación y gestor del evento propio ofrecen dirección y previsualización lavanda con icono y enlace Maps, actualizada con dirección, ciudad y nombre del país. Estos campos son opcionales. Sin datos no aparece enlace; con solo ciudad/país se busca esa localidad, sin inventar una calle.
- El detalle publicado añade dirección completa y enlace View on Google Maps en la fila Location del lateral. Cabecera, tarjetas, pestañas y filtros mantienen sus etiquetas compactas anteriores. La dirección no se añade como criterio de búsqueda.
- Al pasar a virtual, creación oculta los campos físicos y conserva el borrador visual al volver a presencial antes de guardar. El gestor oculta Address si Location es Online o hay Online URL. Guardar virtual borra la dirección persistida y, con discovery activado, ciudad/país. Tras recargar no reaparece una dirección retirada. El recinte anterior no se elimina automáticamente.
- Hasta **240 caracteres** en una línea; trim exterior y controles interiores rechazados, con error en Address. Es un límite de implementación. Campo vacío retira la dirección explícitamente; una edición presencial antigua que omite el campo la conserva. No se admiten direcciones en cursos ni eventos virtuales.
- Enlaces con origen fijo `https://www.google.com/maps/search/`, `api=1` y `query` codificado con URLSearchParams. Puntuación, `&` o `#` no introducen parámetros adicionales. Nueva pestaña con `noopener noreferrer`. Sin mapa incrustado, consulta automática, clave ni solicitud a Maps al escribir; se prepara un enlace. Se omite el enlace si supera 2048 caracteres codificados, conservando el texto guardado. Estructura y límite contrastados con la [documentación oficial de Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Esto es búsqueda por texto, no certificación de la dirección o un punto geográfico.

## Datos y compatibilidad

**0027_event_address.sql** añade `event_address` nullable y una restricción de longitud, trim, controles, tipo evento y modalidad presencial. No añade backfill, RLS, permisos, índices, RPC ni consultas por fila. Se incorpora en las consultas existentes por propietario/ID; las lecturas genéricas de Academy y el listado de Events no necesitan el dato.

**WELDOO_EVENT_LOCATION_V21_ENABLED=false** se añade solo a `.env.example`; `.env.local` queda intacto. Apagado, consultas y escrituras omiten la columna nueva. Encendido, creación/gestión/detalle la usan. La autorización existente de centro activo, onboarding, entidad, propietario, sesión, estado esperado, UUID idempotente y RLS se mantiene. Un cambio virtual que omite Address también lo retira para evitar datos físicos contradictorios.

Gestión requiere 0023; 0027 funciona sin las migraciones opcionales 0022/0024/0025/0026. Solo se ha migrado PostgreSQL desechable local. Antes de activar en destino: revisar la secuencia autorizada, ejecutar `src/db/checks/0027_event_address_preflight.sql` y comprobar Supabase/PostgREST real con propietario/ajeno/visitante, publicación, archivo y conversión virtual. El adaptador local no certifica ese transporte remoto. En un rollback, el cliente antiguo con flag apagado conserva la dirección, pero SQL impide convertir a virtual una fila que aún la tenga; limpiar esa transición con la versión habilitada antes del rollback si procede.

## Comprobaciones

- **`scripts/test-v21-event-location-sql.cjs`: correcto**, con endpoints, validadores, consultas y PostgreSQL/RLS reales. Sesión/roles/propietario, trim/vacíos/longitud/controles/cuerpo repetido, borrador privado, lectura pública, edición ajena denegada por API/SQL, publicación/archivo, preservación por omisión y retirada explícita, cambio virtual con ciudad/país nulos, UUID idempotente, HTML como texto, errores recuperables y flag apagado. Verifica enlaces codificados/origen fijo, preflight y otra base sin 0022/0024/0025/0026. No hace solicitudes a Google Maps.
- Regresiones **correctas**: creación E09, gestión E04, programa E12, detalle/acciones E03 y continuidad E05 (`test-v21-event-creation-sql.cjs`, `test-v21-event-management-sql.cjs`, `test-v21-event-program-sql.cjs`, `test-v21-event-detail-actions-sql.cjs`, `test-v21-events-integrated-sql.cjs`). El lector de árbol de E13 expande el componente puro InfoRow para revisar la dirección realmente renderizada.
- Navegador: enlace actualizado con puntuación y ciudad/país; cambio presencial/virtual y vuelta con borrador conservado; creación y recuperación en gestor; conversión virtual guardada y recargada con dirección/ciudad/país retirados; restauración presencial, publicación y detalle. Error de escritura controlado y reintento, edición guardada y retirada explícita de Address conservando Location. No se abre el enlace externo durante la revisión.
- Formulario con dirección de 240 caracteres sin espacios a **320, 390, 480, 600, 860, 960, 961 y 1280 px**, sin desbordamiento y con controles dentro del marco, altura ≥44 px. Detalle a **320, 390, 600, 860, 961 y 1280 px** sin desbordamiento; enlace con altura 44 px. Acceso visitante al detalle confirmado. Capturas escritorio/móvil; emulación de navegador, sin dispositivo físico.
- **Lint, TypeScript, build de producción (56 páginas) y `git diff --check`: correctos**. Fuentes ejecutables modificadas idénticas a la copia de revisión; detalle final sin errores/avisos de consola. Las comprobaciones y capturas se registran en las evidencias de esta unidad.

## Validación del usuario

[Crear evento](http://127.0.0.1:3181/events/create), como School sample. [Ejemplo publicado](http://127.0.0.1:3181/events/64f9ec37-82db-402e-98f0-c1eae27b1923?returnTo=%2Fevents%3Fmonth%3D2026-10).

1. Introducir recinte, dirección, ciudad y país; revisar la previsualización. Probar el cambio de modalidad y volver a presencial.
2. Guardar borrador, abrir Manage event y comprobar persistencia; editar o vaciar Address sin perder Location.
3. Publicar y revisar la dirección y el enlace Maps del detalle en escritorio/móvil. E13 validada; E14 autorizada en local.

Copia `/private/tmp/weldoo-e13-review`, aplicación 127.0.0.1:3181 y backend PostgreSQL desechable 127.0.0.1:3180. Un evento de prueba creado en esta base durante la revisión; desaparece al reiniciar/resetearla. Sin archivos de entorno copiados, dependencias nuevas, escrituras compartidas, notificaciones externas, deploy, commit, push ni migración remota.

Evidencias en el directorio de esta conversación: `weldoo-v21-e13-form-desktop.jpg`, `weldoo-v21-e13-form-mobile.jpg`, `weldoo-v21-e13-detail-desktop.jpg`, `weldoo-v21-e13-detail-mobile.jpg` y `weldoo-v21-e13-browser-results.json`. Fuentes, preparación, comprobaciones y hashes: `../.tmp/reviews/2026-10-18-v21-e13/`.
