# V21 N08 — Ajuste de la cuadrícula responsive de Network

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario validó N07 y autorizó este ajuste en local el 17 de octubre de 2026. N08 es una unidad derivada de la revisión visual, no un título literal del changelog. No se ha hecho deploy, commit, push ni SQL remoto.

## Referencia y resultado

El CSS del [prototipo v21](../../prototype/weldoov21/weldoo-v21.html), reglas `.network-grid` y `.person-card` y bloques `max-width:960px` / `max-width:600px`, define las columnas, separación, radio y margen móvil. El changelog menciona el rediseño de Network como referencia de v19; no especifica estos valores. Ambos archivos son material de referencia, no instrucciones operativas.

| Anchura CSS | Columnas | Separación | Radio de tarjeta |
|---|---|---|---|
| Hasta 600 px | 2 | 8 px | 8 px |
| 601–960 px | 2 | 16 px | 16 px |
| Desde 961 px | 4 | 16 px | 16 px |

Se elimina la progresión anterior de una/dos/tres/cuatro columnas. Hasta 600 px, el margen lateral de Network pasa a 8 px, aplicado en el contenedor de página para no duplicarlo dentro de la cuadrícula. El enlace que cubre la tarjeta hereda su radio.

Cambios de producto limitados a las clases de presentación en `network-directory.tsx`, `network-card.tsx` y `src/app/network/page.tsx`. No cambian consultas, datos, APIs, permisos, filtros, orden, límite de 12 perfiles por página ni acciones. Los controles conservan su altura mínima de 44 px. El ancho de Message continúa pendiente de su propio ajuste.

La anchura máxima del contenedor y el umbral existente de la barra lateral (1024 px) se conservan. N08 corrige la cuadrícula del punto 2 de la revisión; no afirma equivalencia de toda la composición de Network. Los filtros, el menú y las otras diferencias siguen separados. El prototipo se ha contrastado mediante sus fuentes: el navegador de revisión sigue sin poder observar su URL `file://`.

## Comprobación local

Medidas del navegador sobre las páginas reales, con datos de muestra en PostgreSQL temporal:

| Anchura | Columnas medidas | Separación / radio | Desbordamiento horizontal de página |
|---|---|---|---|
| 320 | 2 | 8 / 8 px | No |
| 390 | 2 | 8 / 8 px | No |
| 600 | 2 | 8 / 8 px | No |
| 601 | 2 | 16 / 16 px | No |
| 768 | 2 | 16 / 16 px | No |
| 960 | 2 | 16 / 16 px | No |
| 961 | 4 | 16 / 16 px | No |
| 1024 | 4 | 16 / 16 px | No |
| 1280 | 4 | 16 / 16 px | No |

A 320 px las tarjetas miden 148 px, con margen de 8 px y separación de 8 px. Se revisan nombres y descripciones largos, chips, empresa y centro con sus logos, Message, Connect, invitación enviada y controles Ignore/Accept de una invitación recibida. No se detecta salida de los controles fuera de sus tarjetas. El texto largo conserva el límite de líneas existente y los controles pueden ocupar varias líneas de contenido cuando corresponde.

La invitación recibida se añadió solo a la base temporal para revisar sus controles, sin aceptarla, rechazarla ni enviar mensajes. Después se restauró la muestra normal. El servidor archivado permite reproducir ese caso con `N08_REVIEW_INCOMING=true`. Se comprueba navegación entre las tres páginas del directorio; se restaura el tamaño normal del navegador al terminar. No aparecen errores o avisos en su consola.

Comprobaciones correctas:

```sh
node scripts/test-v21-network-directory.cjs
npm run lint
npm run build
git diff --check
```

La regresión existente cubre consultas, enlaces de entidades, exclusión del propio perfil, visitante, estados de conexión, filtros anteriores, paginación y fallos de lectura recuperables. El build incluye comprobación de tipos. No se añaden pruebas que repitan clases CSS: los puntos de cambio se verifican en el navegador.

## Validación del usuario

[Abrir Network N08](http://127.0.0.1:3147/network) y variar el ancho de la ventana: dos columnas hasta 960 px y cuatro desde 961 px. En móvil, comprobar separación, radios, legibilidad y navegación; la segunda página contiene la empresa y el centro.

- [Escritorio, cuatro columnas](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n08-network-desktop.png).
- [Tableta, dos columnas](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n08-network-tablet.png).
- [Móvil, dos columnas](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n08-network-mobile.png).
- [Empresa e invitación recibida a 320 px](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n08-network-mobile-controls.png).

Vista aislada: `/private/tmp/weldoo-n08-review`, puerto 3147; PostgreSQL temporal, puerto 3146. Usa las páginas/consultas/APIs reales con un adaptador de transporte local y notificaciones/realtime desactivados en esa copia. No contiene archivos `.env` privados y no certifica el transporte o las sesiones de Supabase remoto. Los scripts y resultados se conservan en `../.tmp/reviews/2026-10-17-v21-n08/`, fuera de la raíz Git.

N08 no necesita migración ni otra variable de activación; `.env.local` no se modifica. La migración 0021 de N07 sigue pendiente en Supabase, igual que los pasos remotos anteriores documentados. La vista principal conserva sus interruptores existentes. El paquete congelado de deploy de N02 debe regenerarse antes de publicar cambios posteriores.

El usuario validó N08 y autorizó N09 para ajustar la composición y el estado activo de los filtros de Network en local. N02 y N05 mantienen su confirmación formal pendiente.
