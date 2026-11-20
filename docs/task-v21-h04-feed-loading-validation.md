# V21 H04 — Carga progresiva y estados

Fecha: 4 de octubre de 2026. Implementación y revisión local completadas; sin despliegue.

## Problemas reproducidos

La revisión anterior a los cambios detectó un bucle de peticiones a una página que devolvía 503: al terminar el intento, el observador se volvía a conectar y solicitaba la misma página sin esperar al usuario. También se reprodujo la pérdida de texto expandido y del borrador de comentario al guardar una publicación: la clave de Home dependía de las interacciones y volvía a montar la lista. Las páginas posteriores se eliminaban de su estado y podían cargarse otra vez automáticamente.

## Cambios

- Se conserva la paginación existente de cinco publicaciones, con precarga al acercarse al final y eliminación de duplicados por ID. La consulta añade ID como segundo criterio de orden para resolver empates de fecha de manera estable; los números de página internos no válidos vuelven a la primera página.
- Una referencia bloquea inmediatamente las peticiones simultáneas. Si llega una actualización del servidor durante la carga de otra página, espera a que termine la petición actual. Al abandonar la lista, la petición pendiente se cancela.
- Un error detiene la precarga automática. Try again reintenta la siguiente página pendiente o la actualización que falló; no borra las publicaciones cargadas ni avanza el número de página con un resultado fallido.
- Las respuestas se comprueban antes de incorporarlas: número de página esperado, colección de publicaciones e indicador de continuación. Una respuesta ilegible o inválida conserva la lista y permite reintentar.
- Se distinguen Loading more posts, Updating posts, error, feed vacío y fin de lista. La lista indica actividad y los estados tienen texto accesible. El spinner respeta la preferencia de reducir movimiento.
- Home utiliza una clave estable por usuario. Actualizar una interacción, editar o publicar vuelve a consultar la ventana de páginas cargadas sin desmontar las tarjetas. Se incorpora la primera página recibida del servidor y se consultan las siguientes en orden; el resultado se aplica cuando está completo.
- Una publicación nueva al principio puede ampliar la ventana una página para conservar su cola anterior. Antes de aplicar el resultado se mide una tarjeta visible y después se ajusta el scroll a su posición; se respeta el desplazamiento realizado durante la espera.
- Los contadores reciben los datos renovados sin desmontar el texto ni los comentarios de la tarjeta. Las vistas previas de comentarios se sincronizan cuando cambia su contenido, conservando el borrador y los comentarios adicionales conocidos. Si la vista previa es parcial, se mantiene la posibilidad de volver a consultar todos los comentarios.
- Si falla la consulta inicial de publicaciones, Home conserva su estructura y ofrece un reintento del feed. Un fallo no se presenta como No posts yet; tampoco sustituye una lista ya cargada por un vacío en una actualización posterior.

## Comprobaciones

Se utilizaron dieciséis publicaciones sintéticas, distribuidas en cuatro respuestas con un ID repetido en el límite de cada página. Un proxy temporal interceptó la lectura paginada y **todas las escrituras a /api/**. Las acciones modificaron exclusivamente un archivo local; no escribieron en el servicio compartido.

| Comprobación | Resultado |
|---|---|
| Carga progresiva | Cuatro páginas: 5, 9, 13 y 16 tarjetas únicas. Los IDs repetidos entre respuestas no duplican tarjetas. Fin de lista visible al terminar. |
| Error de página | Una respuesta 503 mantiene las cinco tarjetas iniciales. El aviso y Try again permanecen estables; no se registran nuevos intentos automáticos mientras dura el error. |
| Doble clic en reintento | Una única petición a la página 2. Recupera la página pendiente y continúa desde ella. |
| Actualización durante paginación | Se solicitó una actualización mientras se cargaba la página 2. El registro muestra dos peticiones a esa página en secuencia —carga y actualización—, siempre con una sola petición de feed activa. Las nueve tarjetas y el borrador se conservan. |
| Interacción en primera página | Like conserva páginas posteriores, comentario abierto, borrador y texto expandido. |
| Interacción en página posterior | En la publicación 13 se conservan dieciséis tarjetas, comentario publicado, borrador y texto expandido. Posición medida tras iniciar la acción y al finalizar la actualización: 80,57 px en ambos casos. |
| Publicar | Envío de texto al proxy: aparece una nueva publicación local y se mantienen las dieciséis anteriores. Borrador y expansión de la publicación 13 conservados; posición medida durante y después de actualizar: 11,57 px en ambos casos. |
| Error al actualizar varias páginas | La actualización falla en la página 2 y mantiene las diecisiete tarjetas, expansión y borrador. Reintento consulta páginas 1 a 4 en secuencia y recupera el fin de lista. |
| Comentario renovado | Cambio de un comentario en el archivo local, seguido de actualización: el texto nuevo aparece sin perder el borrador. Posición de la tarjeta: 16,5 px antes y después. |
| Primera carga fallida | Aviso y reintento, sin No posts yet. Try again recupera las cinco primeras publicaciones locales. |
| Feed vacío | No posts yet, sin fin de lista ni spinner permanente; lista sin actividad. |
| Consulta y API reales con cliente simulado | Trece filas en tres páginas de 5/5/3; rangos con fila adicional para detectar continuación; orden fecha/ID; IDs únicos; permisos de visitante; páginas válidas, fraccionarias, negativas y no numéricas; error de lectura devuelve 500. |
| Home real con consulta simulada fallida | El componente de Home devuelve FeedList con datos vacíos, mensaje recuperable y clave estable de visitante, conservando la estructura exterior. |
| Home con datos existentes | Revisión en lectura con Demo User a 1440×900. Primera página visible, sin error ni desbordamiento horizontal. No se hicieron acciones sobre esos posts. |
| Móvil | Error y reintento, conservación de la lista y fin de lista comprobados a 390×844. Ancho de documento: 390 px. |
| Navegador | Sin errores de hidratación capturados durante la revisión. |
| Calidad | ESLint, TypeScript, compilación de producción y revisión de diferencias correctos. La compilación final excluye la ruta temporal de pruebas. |

## Evidencia y límites

Capturas de las pruebas aisladas:

- [Error recuperable en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h04-feed-error-mobile.png).
- [Lista recuperada y fin de lista en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h04-feed-end-mobile.png).
- [Comentario y borrador conservados](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h04-feed-context.png).
- [Primera carga fallida](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h04-feed-initial-error.png).
- [Feed vacío](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h04-feed-empty.png).
- [Home existente en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h04-home-desktop.png).

La persistencia y los errores de las acciones se probaron con respuestas y datos locales. No se crearon publicaciones, likes, guardados o comentarios en Supabase durante H04. Los permisos y migraciones existentes no se modifican.

La paginación sigue usando posiciones, no un cursor ni una instantánea de base de datos. La eliminación de duplicados y la ventana adicional cubren los casos ejercitados, pero no garantizan una lectura completa bajo inserciones o eliminaciones masivas concurrentes. El coste de una actualización aumenta con las páginas ya cargadas. Las vistas previas parciales no certifican que todos los comentarios conocidos sigan vigentes: se conserva la consulta de todos los comentarios.

Se retiró la página temporal de pruebas, se cerraron las pestañas y los servidores y se restauró el tamaño del navegador. Configuración privada y datos compartidos conservados.

Siguiente unidad: **V21 H08 Cierre de la primera entrega**, para la revisión integrada de Base y Home por roles, según el [plan v21](weldoo-v21-implementation-plan-es.md).
