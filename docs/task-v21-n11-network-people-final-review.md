# V21 N11 — Revisión final de Network y People

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario validó N10 y autorizó este repaso final el 17 de octubre de 2026. N11 es una unidad de revisión conjunta añadida al plan, no un título literal del changelog. No se ha hecho deploy, commit, push ni SQL remoto.

## Resultado

**No se detectan incidencias nuevas dentro del alcance local revisado.** Los cinco hallazgos de la revisión original están corregidos y las unidades N06–N10 fueron validadas por el usuario. N11 no necesita cambios de código de producto, políticas ni migraciones: reúne la comprobación funcional y visual del conjunto actual, incluidas las regresiones de N02/N05. Sus confirmaciones formales previas siguen pendientes; este documento no las marca automáticamente como aceptadas.

| Área | Resultado conjunto |
|---|---|
| People, N06 | Portada de 60 px, avatar de 80 px, contenido centrado, Message completo y retirada con confirmación. Sin el contenedor visual antiguo. |
| Identidad, N07 | Empresa y centro conservan nombre, logo y enlace de entidad entre People, contactos en común y Message. Se mantiene el ID de cuenta para relaciones/mensajes y la alternativa segura para entidades ausentes/ambiguas. |
| Cuadrícula, N08 | Dos columnas hasta 960 px y cuatro desde 961 px; separación/radio de 8 px en móvil y 16 px desde 601 px. |
| Filtros, N09 | Categorías desplegadas, contador, modal de hasta 680 px, aplicación explícita y estado índigo persistente tras recargar. |
| Message, N10 | Ancho completo en tarjetas; destinos por cuenta y acceso al historial conservados. |
| Conexiones | Cancelar, rechazar, aceptar, retirar y reconectar pasan para los tres roles con handlers y SQL reales en PostgreSQL temporal. El historial se reutiliza y el envío obsoleto queda bloqueado. |
| Privacidad | People propio, destinatarios y acciones siguen protegidos. Visitante/perfil ajeno no obtiene las pestañas privadas manipulando la URL. |

Se relee el changelog para People y navegación y se contrasta el resultado con las fuentes del prototipo. La comparación visual del prototipo sigue basada en su HTML/CSS: el navegador de revisión no permite observar `file://`. No se afirma una comparación nueva de capturas renderizadas de ambas versiones ni equivalencia exacta de todo el producto.

Se conservan las adaptaciones ya documentadas: People usa conexiones aceptadas activas y páginas de 20, frente a las 12 muestras con `mutual > 0` de la demo; Network pagina de 12 en 12; Message requiere conexión aceptada; los filtros se aplican con Apply y usan menos columnas en móvil; los controles conservan al menos 44 px de altura. N08 mantiene el contenedor y el umbral existente de barra lateral. El menú My Activity y los destinos por rol continúan fuera de este cierre.

## Regresión ejecutada

Todas las comprobaciones siguientes pasan:

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-integrated-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-mutual-identity-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-connections-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-messages-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-filters-sql.cjs
node scripts/test-v21-network-directory.cjs
node scripts/test-v21-network-filters.cjs
node scripts/test-v21-network-connections.cjs
node scripts/test-v21-profile-tab-pages.cjs
node scripts/test-v21-profile-integrated-pages.cjs
node --test tests/site-access.test.mjs
npm run lint
npm run build
git diff --check
```

Incluyen tres roles y visitante, autorización/validación de APIs, RLS del grafo, concesiones y configuración de funciones, identidad única/ausente/duplicada, orden canónico antes de paginar, 1.220 conexiones para People/destinatarios, 1.205 coincidencias de filtros, 120 combinaciones de páginas de Perfil y seis pruebas de acceso privado. El aviso de Node sobre detección del formato de módulo en `site-access.ts` sigue presente; sus seis pruebas pasan. Las escrituras de integración son de muestras desechables locales.

Lint, tipos y build de producción correctos. Se comprueba que 242 archivos de aplicación sin adaptaciones son idénticos entre fuentes actuales y vista de revisión. Las seis adaptaciones son proxy, layout con barra de revisión, clientes de transporte servidor/navegador, notificaciones desactivadas y compensación de altura del inbox. La copia no contiene archivos `.env` privados y las rutas de revisión no entran en el build de producción.

## Comprobación de navegador

En la misma muestra integrada:

- Network y People se miden a 320, 390, 768, 960, 961 y 1280 px. Columnas, separación y radio correctos, sin desbordamiento horizontal; Message ocupa el ancho interior. People mantiene portada de 60 px y avatar de 80 px.
- People profesional devuelve 20 tarjetas y después 4. La segunda página muestra nombre largo, centro, empresa y Blair; las organizaciones tienen sus logos y enlaces de entidad.
- People de empresa y centro muestra Alex y Blair con Message. Un perfil ajeno no muestra sus pestañas ni conexiones privadas.
- Se abre la confirmación de retirada y se cancela con Keep connection. No se retira ninguna conexión desde el navegador.
- Message de empresa abre el historial existente y su identidad correcta. No se envía ningún mensaje ni solicitud en la revisión visual; la lectura puede actualizar el marcador local del historial.
- Welder filtra a Blair; tras recargar, Advanced filter conserva índigo y contador 1. El diálogo de contactos en común muestra 23 miembros en páginas de 20/3. Nombre, enlace y archivo de imagen coinciden exactamente con People para ambas organizaciones.
- El visitante ve Network público, sin acciones Message/Connect. La URL del perfil con `tab=people` no revela People privado. Inbox redirige a Sign in.

Sin errores ni avisos de consola al terminar; tamaño normal del navegador restaurado y muestra devuelta a Alex.

## Límites y publicación

La revisión usa las páginas, consultas y APIs reales con transporte adaptado hacia PostgreSQL temporal. No certifica PostgREST, autenticación Supabase, sesiones independientes, entrega de notificaciones, realtime, teléfono físico ni rendimiento bajo carga. El recorrido de contención entre sesiones de base independientes sigue pendiente del entorno autorizado.

No se ha modificado `.env.local` ni activado funciones en la base compartida. Antes de una publicación deben revisarse y aplicar solo las migraciones que falten, en orden hasta 0021, ejecutar `v21-release-preflight.sql`, `n03-network-preflight.sql`, `n04-message-preflight.sql` y `n07-mutual-identity-preflight.sql`, y validar los permisos, sesiones y recorridos reales del destino. Los interruptores de Perfil profesional, organizaciones y contactos en común se activan por separado después de sus comprobaciones.

El paquete congelado hasta N02 no contiene los cambios posteriores. Hay que regenerar el candidato antes de publicar; N11 no es una autorización de deploy ni una declaración de preparación para producción.

## Validación del usuario

Abrir [Network N11](http://127.0.0.1:3153/network) y [People de Alex, segunda página](http://127.0.0.1:3153/professionals/11000000-0000-4000-8000-000000000001?tab=people&peoplePage=2). La barra indica N11 local preview. Permite cambiar a empresa, centro o visitante; Reset sample restablece únicamente la base temporal.

1. Revisar Network y People en móvil y escritorio, incluyendo nombres largos y Message.
2. Aplicar Welder, recargar y abrir los 23 contactos compartidos de Blair; comparar nombre/logo de empresa y centro con People.
3. Revisar People con los tres roles y el acceso público como visitante. Volver a Alex para la validación final.

- [Network en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n11-network-desktop.png).
- [People en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n11-people-desktop.png).
- [People en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n11-people-mobile.png).

Vista en `/private/tmp/weldoo-n11-review`, aplicación 3153 y PostgreSQL temporal 3152. Scripts y resultados conservados en `../.tmp/reviews/2026-10-17-v21-n11/`, fuera de la raíz Git. Las capturas y resultados JSON se conservan junto a las evidencias anteriores.

El usuario validó N11 y autorizó B03 para completar el menú My Activity pendiente del changelog y del alcance B02 en local. Events no se ha iniciado.
