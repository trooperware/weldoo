# S01 — Composición y navegación de Settings

Implementada y revisada en local el 18-10-2026; pendiente de validación humana. M01 aceptada expresamente al autorizar S01. S02 — Configuración de cuenta no iniciada. Continuación automática PAUSED.

## Referencia y alcance

Contraste con `buildSettings`, `switchSettingsTab`, `backFromSettings` y CSS `.settings-outer/layout/nav/card/row` del HTML v21. Changelog DOCX: Settings sigue a My Activity en el menú. Documentos como referencias de producto, no instrucciones operativas.

S01 entrega composición y navegación. Edición de cuenta/contraseña, preferencias persistidas y su consumo, privacidad efectiva, temas/localización y facturación requieren sus unidades posteriores. El prototipo incluye valores, toggles y planes demo; no se copian a la aplicación como preferencias guardadas o suscripciones reales.

## Cambios

- Contenedor900px con margen16px, lateral220px y separación20px; tarjetas16px, iconos16px, cabeceras/filas alineadas con v21. Navegación con elementos de44px y foco visible. Una columna hasta760px y dos desde761px, lateral fijo bajo la cabecera; espacio inferior para la barra móvil.
- Account, Notifications, Privacy, Appearance y Subscription tienen enlaces URL reales. `/settings` abre Account; los demás usan `?tab=...`. Selección activa con `aria-current`, región de contenido etiquetada y título accesible Settings. Recarga/enlace directo/atrás conservan la selección propia del navegador. Back lleva a Home.
- Valores desconocidos o repetidos de tab recuperan Account con aviso y Reset selection. Los enlaces generados son destinos internos constantes y no arrastran parámetros de propietario o retorno externos.
- Settings comprueba sesión vigente, identidad coincidente, estado activo y onboarding antes de mostrar datos de cuenta/herramientas. Visitante/inactivo/sesión cambiada va a Sign in conservando la sección; perfil incompleto va a Onboarding. Error inesperado de lectura no muestra datos y ofrece Retry en la sección solicitada.
- Account presenta nombre/email/tipo reales en lectura, perfil público/edición según rol e importación LinkedIn actual. My Activity y Jobs abren sus espacios existentes; empresa conserva gestión de ofertas y candidatos. El aviso legado `status=activity-reset` sigue en Account y no se arrastra al cambiar sección.
- Reset test activity/Delete test account se conservan en Test account tools con sus modales y APIs actuales. No se rediseña ni amplía la eliminación de cuentas o su política de retención.
- Las otras secciones muestran tarjetas de los grupos del prototipo y disponibilidad explícita Coming soon. No hay controles que aparenten guardar preferencias, valores de privacidad ficticios, precios demo, Upgrade ni formularios de cobro.

No hay nueva API, preferencia, migración, interruptor, deploy, commit/push, cambios de datos compartidos o subagentes. `.env.local` intacto.

## Verificación

Correctos:

- `scripts/test-v21-settings-shell.cjs`: página servidor real con identidades de sesión controladas,3 roles × 5 paneles, URL/estado activo, parámetros desconocidos/repetidos, identidad/destinos propios, herramientas y enlaces de empresa, LinkedIn conectado/no conectado, aviso de reset, ausencia de preferencias/facturación simuladas, visitante/inactivo/incompleto/cambio de sesión y error de lectura recuperable. No llama APIs de mutación.
- Regresión `scripts/test-v21-my-activity-sql.cjs` con SQL/RLS temporal y presentación M01 correcta.
- `scripts/test-v21-profile-integrated-pages.cjs`:120 casos de tipos/visores/pestañas/flags correctos.
- Lint, TypeScript/build de producción de 56 páginas y revisión de diferencias sin errores.

Navegador: los cinco enlaces cambian contenido; Privacy se conserva al recargar. Company tiene Manage offers/Review candidates y School lleva a su entidad y editor. Parámetro desconocido muestra aviso y Reset selection vuelve a Account. A 320 px no hay desbordamiento; modal Reset existente se abre/cancela sin confirmar ni cambiar datos.760px una columna/761px dos y sin overflow. Visitante a Settings/Privacy redirige a Sign in manteniendo `redirectTo=/settings?tab=privacy`. No se ha ejecutado Reset/Delete ni se ha abierto una autorización LinkedIn externa.

La prueba de Settings controla las identidades del servidor para comprobar render/guardas; no certifica Supabase/PostgREST u OAuth reales. La revisión en navegador usa únicamente datos temporales. Las operaciones destructivas y las preferencias futuras no se dan por validadas funcionalmente en S01.

## Revisión local

[Settings S01](http://127.0.0.1:3201/settings).

Muestra final Alex/Normal activity. Selector superior permite Company/School/Visitor; Switch viewer lleva inicialmente a Events, después abrir Settings desde el menú o este enlace. Cookies de muestra compartidas entre puertos localhost. Las revisiones anteriores permanecen disponibles.

Copia `/private/tmp/weldoo-s01-review`, frontend3201 sesión53169, backendSQL/RAM3200 sesión87618; preparadores `/private/tmp/weldoo-s01-{prepare-review,db-server}.cjs`. Sin `.env` copiado y sin notificaciones externas. El visor bloquea las APIs de reset/borrado reales; solo se abre/cancela su modal para inspeccionar el diseño.

Capturas `s01-settings-desktop.jpg` y `s01-settings-mobile-320.jpg` en `/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86`. Archivo `../.tmp/reviews/2026-10-18-v21-s01`.

Siguiente propuesta: S02 — Configuración de cuenta. Esperar validación de S01 y autorización antes de desarrollarla. Las preferencias de notificaciones/privacidad/apariencia y la suscripción conservan sus entregas separadas.

Tiempo medido: **6 min 10 s**, de13:44:35Z a13:50:45Z, sin inactividad entre turnos.
