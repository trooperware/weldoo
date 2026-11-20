# V21 N10 — Ajuste del ancho de Message en las tarjetas de Network

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario validó N09 y autorizó N10 el 17 de octubre de 2026. Unidad derivada de la revisión visual, no título literal del changelog. No se ha hecho deploy, commit, push ni SQL remoto.

## Cambio

`network-card.tsx` pasa la opción existente `fullWidth` a `ProfileMessageButton` para conexiones aceptadas. Message ocupa toda la anchura interior disponible, como Connect y la regla `.p-conn-btn { width:100% }` del [prototipo v21](../../prototype/weldoov21/weldoo-v21.html). Se conservan los márgenes interiores de la tarjeta y la altura mínima de 44 px.

Es el único cambio de producto de N10. El componente de botón, sus estilos compartidos, el ID de cuenta del destinatario, la URL y los permisos no cambian. Las cabeceras conservan el tamaño compacto; People ya usa anchura completa desde N06. No requiere migración ni nueva configuración.

## Comprobación

En navegador, los doce botones de la primera página llenan exactamente su contenedor y conservan al menos 44 px de altura en cinco anchuras. Sin desbordamiento horizontal:

| Viewport | Ancho del primer botón |
|---|---|
| 320 px | 122 px |
| 390 px | 157 px |
| 768 px | 326 px |
| 1024 px | 141,75 px |
| 1280 px | 177,75 px |

Se revisan profesional con nombre largo, empresa y centro. La empresa conserva `/messages?recipient=11000000-0000-4000-8000-000000000002` y el centro el ID de cuenta terminado en `0003`. El clic en Message de la empresa abre el historial de muestra existente con su identidad correcta; no se envía ningún mensaje ni solicitud. En la cabecera pública de empresa, Message sigue sin `w-full` y mide 105,83 px. Se restaura el tamaño normal del navegador y no aparecen errores o avisos en consola.

Pasan `node scripts/test-v21-network-directory.cjs`, `npm run lint`, `npm run build` (incluidos tipos) y `git diff --check`. No se añaden pruebas que repliquen esta opción de presentación.

## Validación del usuario

[Abrir Network N10](http://127.0.0.1:3151/network). Comparar Message en las tarjetas en móvil y escritorio; los filtros Company y School permiten revisar ambas organizaciones.

- [Escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n10-message-desktop.png).
- [Móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n10-message-mobile.png).

Muestra aislada en `/private/tmp/weldoo-n10-review`, aplicación 3151 y PostgreSQL temporal 3150. Usa páginas/consultas/APIs reales con transporte local adaptado; notificaciones y realtime desactivados en la copia. No contiene archivos `.env` privados ni certifica el transporte o las sesiones remotas. Scripts y resultados archivados en `../.tmp/reviews/2026-10-17-v21-n10/`.

`.env.local` y las activaciones remotas no se modifican. Las migraciones anteriores siguen pendientes según sus documentos; el paquete congelado hasta N02 debe regenerarse antes de publicar. N02 y N05 conservan su validación formal pendiente.

El usuario validó N10 y autorizó N11 para la revisión final de Network y People en local; menú y Events siguen separados.
