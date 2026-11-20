# V21 N05 — Cierre integrado de Network y People

Seguimiento: la [revisión final N11](task-v21-n11-network-people-final-review.md) vuelve a comprobar este alcance con las correcciones visuales N06–N10 y la migración local 0021. El informe siguiente conserva la evidencia histórica de N05; N05 mantiene su confirmación formal pendiente.

Estado: **revisión integrada local completada; pendiente de validación del usuario**. El usuario validó N04 y autorizó N05 en local el 17 de octubre de 2026. N01, N03 y N04 están validadas; N02 mantiene pendiente su confirmación formal. No se ha hecho commit, push, deploy ni aplicado SQL remoto.

## Resultado del cierre

Se comprueban conjuntamente las páginas, consultas, handlers, políticas y migraciones de Network, People y Message. No ha sido necesario cambiar el comportamiento de producto en N05: se incorpora una regresión integrada reproducible y se amplía el adaptador de pruebas para ejecutar también la RPC real de contactos en común. Las funciones de mensajes y contactos se prueban juntas sobre la misma base temporal, con las migraciones hasta 0020.

| Recorrido | Evidencia local |
|---|---|
| Home → Network → perfil propio → People | Profesional, empresa y centro; identidad y URL de entidad conservadas. Home usa un feed vacío de muestra: no certifica publicación ni carga de medios. |
| Perfiles ajenos y visitante | People no se expone; el directorio público sigue disponible y no permite acciones autenticadas. Message exige sesión. |
| Búsqueda, tipos y paginación | Página siguiente, retroceso y recarga; búsqueda conserva tipo y reinicia página; filtros mantienen selección en URL. |
| Filtros técnicos | Combinación rol/inspección/proceso con PostgreSQL temporal; sin resultados, retirada de chips y URL inválida con recuperación. |
| Invitación → conexión → People → Message | Cancelar, rechazar y aceptar usando los handlers reales y RLS; lectura de invitaciones desde la otra cuenta; People/destinatarios excluyen pendientes y retirados. |
| Retirada → reconexión | Se conserva el historial, se bloquea el envío obsoleto y al reconectar se reutiliza la misma conversación. Probado para los tres roles en SQL/API. |
| Contactos en común | RPC 0019 y permisos junto con 0020; recuento cambia al retirar y vuelve al reconectar; diálogo con 23 miembros en páginas de 20/3. |
| Apertura de Message | Desde People no escribe ni crea conversación; se conserva la distinción entre cuenta destinataria y entidad de perfil. |
| Móvil/escritorio | Network, filtros y People a 320, 390, 768 y 1440 px; sin desbordamiento horizontal. La revisión de conversación, errores y dos sesiones de N04 sigue documentada en su unidad. |

La muestra de navegador usa las páginas y endpoints reales, con una adaptación de transporte hacia PostgreSQL temporal. No es PostgREST ni Supabase remoto. Las notificaciones externas y realtime están desactivados en esa copia. Los envíos, solicitudes y retiradas de prueba no afectan a Weldoo compartido.

## Comprobaciones reproducibles

Desde la raíz Git `app`, con PGlite disponible fuera de las dependencias de producción:

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-integrated-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-messages-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-connections-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-filters-sql.cjs
node scripts/test-v21-network-directory.cjs
node scripts/test-v21-network-filters.cjs
node scripts/test-v21-network-connections.cjs
node scripts/test-v21-profile-integrated-pages.cjs
node --test tests/site-access.test.mjs
npm run lint
npm run build
```

Resultados correctos. La nueva regresión integrada recorre las transiciones completas para profesional, empresa y centro; comprueba privacidad de People, destinatarios, apertura sin escritura, rechazo de envío tras retirada, reutilización de historial al reconectar y contactos en común activados/desactivados. Se mantienen los negativos SQL/API de N03/N04, los 1.220 enlaces de People, las 1.205 coincidencias de filtros, los 120 casos de páginas de Perfil y las seis pruebas de acceso privado. La prueba de acceso conserva un aviso de Node sobre detección de formato de módulo; las seis pruebas pasan.

Lint, tipos y build de producción pasan. El manifiesto del build no contiene rutas `/review`. La búsqueda de los valores de tres credenciales privadas conocidas en 310 archivos de fuente y cliente compilado devuelve cero coincidencias; no equivale a una auditoría completa de secretos. La copia de revisión no contiene archivos `.env` privados. `.env.local` no se ha cambiado y sus tres activaciones v21 siguen desactivadas.

La comprobación final sobre el build local devuelve Network 200, Messages redirige a login, las APIs de conversaciones/destinatarios anónimas responden 401 y `/review/session` responde 404. La vista aislada N05 responde 200.

## Persistencia y activación pendientes

| Pieza | Local | Entorno de destino |
|---|---|---|
| 0017: roles y competencias profesionales | Validada por las pruebas previas de P02 y regresión de filtros | Revisar/aplicar si falta; activar `WELDOO_PROFILE_SKILLS_V21_ENABLED` después de comprobar permisos y guardado. |
| 0018: estado y tipos de negocio de organizaciones | Validada previamente en P03; incluida en la base integrada | Revisar/aplicar si falta; activar `WELDOO_ORGANISATION_PROFILE_V21_ENABLED` por separado. |
| 0019: contactos en común | RPC, límites, grants, RLS y preflight comprobados en N03 y regresión integrada | Pendiente de aplicar/verificar y activar `WELDOO_NETWORK_MUTUALS_V21_ENABLED`. Un fallo conserva «sin dato», no inventa cero. |
| 0020: continuidad del chat directo | RPC y triggers, retirada, reutilización y permisos comprobados en N04/N05 | Pendiente de aplicar/verificar. No tiene un interruptor de activación; conserva la firma RPC anterior. |

Antes de publicar hay que identificar la base de destino, revisar el historial de migraciones y ejecutar los preflights de solo lectura: `v21-release-preflight.sql`, `n03-network-preflight.sql` y `n04-message-preflight.sql`. Aplicar únicamente lo que falte y en orden, sin reiniciar el esquema ni cargar muestras. Verificar después sesiones, concesiones y RLS reales, guardados de Perfil para los tres roles y el recorrido de dos cuentas autorizadas de conexión/mensajes. Esa validación remota no se ha realizado en N05.

El paquete congelado hasta N02 no incluye N03/N04/N05 ni 0019/0020. Debe regenerarse y verificarse antes de una futura Preview protegida. No se declara listo para producción por haber pasado la revisión local.

## Límites conservados

- PostgreSQL temporal de un proceso no prueba contención con sesiones de base independientes ni rendimiento bajo carga. Los bloqueos de 0020 siguen pendientes de esa comprobación en un entorno autorizado.
- People y la búsqueda de destinatarios filtran miembros activos antes de paginar, pero una búsqueda sin coincidencias puede recorrer muchas conexiones. El directorio conserva su estrategia de lectura y ordenación anterior. Para una red grande hacen falta consultas indexadas y medición específicas.
- El inbox conserva sus límites de carga de historial; no se añade paginación completa ni se fusionan conversaciones duplicadas antiguas.
- El navegador de muestra no valida entrega de notificaciones, realtime, autenticación Supabase, teléfono físico ni permisos PostgREST del destino. La validación profesional real previa de P05 sigue siendo una lectura, no una prueba de guardado remoto.

## Revisión del usuario

Abrir [Network N05](http://127.0.0.1:3141/network). La barra indica **N05 local preview** y permite elegir profesional, empresa, centro, miembro sin conexión o visitante. Reset sample restablece únicamente PostgreSQL temporal.

1. Abrir Home, volver a Network y entrar en el perfil propio y People. Repetir con empresa y centro; los perfiles ajenos no muestran sus pestañas privadas.
2. Buscar `Sample Welder`, alternar Professional y navegar entre páginas. Abrir Advanced filter, aplicar/retirar una ubicación y recargar.
3. Buscar `Blair`, abrir los 23 contactos en común y pasar a la segunda página. Message abre un borrador vacío sin enviar.
4. Buscar `Casey`, enviar la solicitud de muestra, cambiar a Casey y aceptarla en invitaciones. Volver a Alex: Casey aparece en People, segunda página. Abrir Message y cancelar; después se puede comprobar retirada y reconexión con los datos de muestra.
5. Cambiar a Visitor y comprobar lectura pública y ausencia de People/Message privados.

- [Network en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n05-network-desktop.png).
- [Network en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n05-network-mobile.png).
- [Contactos en común](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n05-mutuals-desktop.png).

El informe de navegador y los scripts de preparación/revisión se conservan en `../.tmp/reviews/2026-10-17-v21-n05/`, fuera de la raíz Git. El código y las rutas de muestra viven fuera del repositorio, en `/private/tmp/weldoo-n05-review`; PostgreSQL usa 3140 y la copia de revisión 3141. No entran en el build ni en el paquete de publicación. Las evidencias se conservan fuera de las fuentes de producción. Las vistas anteriores N03 (3137) y N04 (3138/3139) se han detenido; sus capturas y fuentes temporales se conservan como evidencia. N02 mantiene su vista anterior mientras espera validación formal. Los datos son desechables y no requieren limpieza en Supabase.

## Siguiente propuesta

Tras validar N05: **E01 — Composición y tarjetas de Events**. Adaptar el listado y sus tarjetas con los permisos actuales, imágenes alternativas y estados de carga/vacío/error. Después: E02 filtros/calendario, E03 detalle/guardados/interés, E04 gestión/permisos de creación y E05 continuidad con la pestaña Events y cierre.

Las unidades están detalladas en el [plan v21](weldoo-v21-implementation-plan-es.md). Son una propuesta de ejecución del área original; no se atribuyen códigos E01–E05 al changelog. E01 no necesita ampliar creadores ni convertir interés en inscripción. Esas decisiones deben resolverse antes de habilitar nuevas operaciones de gestión o estados de asistencia. No se ha empezado Events en esta unidad.
