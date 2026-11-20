# V21 H02 — Editor de publicaciones y medios

Fecha: 4 de octubre de 2026. Implementación y revisión local completadas con la cuenta demo profesional; sin despliegue.

## Cambios

- El editor utiliza un diálogo modal nativo con título accesible, fondo inactivo y bloqueo del scroll exterior. Abre el campo de texto o el selector de medios con foco, mantiene Tab y Shift+Tab dentro y devuelve el foco al botón de apertura. Escape, cierre y pulsación exterior funcionan fuera del envío.
- Se conservan texto, fotos, selección en dos pasos, carrusel y la API de publicaciones existente. No se añade Article.
- El contador conserva el límite de 1.000 caracteres. El campo identifica los errores de texto para lectores de pantalla; las miniaturas tienen botones de retirada con nombre accesible. Los selectores ocultos no entran en el recorrido del teclado.
- El selector comprueba el máximo de 12 fotos antes de cualquier subida, además de los formatos JPEG/PNG/WebP y el límite de 5 MiB por foto del bucket existente. Cliente y validador del servidor comparten el límite de cantidad. Una selección inválida conserva las fotos válidas anteriores; avanzar limpia el aviso de esa selección rechazada.
- El bloqueo de envío es inmediato mediante una referencia, además del estado visual. Mientras se publica, el texto es de solo lectura y no se puede cerrar ni volver al selector. Los errores mantienen texto y medios para reintentar.
- Las subidas completadas se conservan durante el borrador. Si una foto falla o falla la petición de publicación, el reintento reutiliza las URLs completadas en vez de volver a subir esas fotos. Las URLs locales de vista previa se liberan al retirar, reemplazar, cancelar, publicar o desmontar el editor.
- Video muestra «Preview» en Home y «Video preview» en ambos pasos, con aviso explícito de que no publica. El paso de composición ofrece «Close preview», sin botón de envío ni mensaje de publicación completada. La publicación real de vídeo sigue pendiente de H06.
- Los pies de selección y composición tienen identidad separada y Next cancela su acción predeterminada. Esto evita que el navegador convierta el clic de cambio de paso en un envío al sustituir Next por Post. El manejador también rechaza envíos desde el paso de selección.

## Comprobaciones

| Comprobación | Resultado |
|---|---|
| ESLint, TypeScript, compilación de producción y revisión de diferencias | Correctos. |
| Texto vacío o solo espacios | Post desactivado. |
| 1.000 caracteres | Contador correcto y publicación habilitada. El esquema real acepta 1.000 y rechaza 1.001. |
| Esquema real de publicaciones | Comprobados texto vacío, recorte de espacios, 12/13 URLs de fotos y URL inválida, sin escribir datos. |
| Fotos en móvil | Selección y vista previa de dos PNG; carrusel; Back conserva el texto; Next con ratón y Enter conserva el borrador sin enviar. |
| Selección inválida | 13 fotos, PNG de más de 5 MiB y archivo de texto rechazados antes de subir; selección válida anterior conservada. |
| Cancelar y reabrir | Fotos y texto anteriores eliminados; Next desactivado sin fotos. Video también reabre sin archivo. |
| Error y reintento | Proxy temporal local intercepta únicamente POST /api/feed/posts: un error 503 conserva el texto y permite reintentar; respuestas de éxito cierran el editor, limpian el borrador y refrescan Home. No crean publicaciones reales. |
| Envío en curso | Formulario ocupado, texto de solo lectura, botones de cierre desactivados y Escape bloqueado. |
| Reintento de fotos | Ejecución del helper real extraído del componente con subida simulada: fallo parcial conserva la primera URL; segundo intento sube solo la foto fallida y mantiene el orden; un intento adicional reutiliza ambas URLs. |
| Teclado | Foco inicial, Tab/Shift+Tab circular, Escape y devolución del foco comprobados. El cierre exterior también devuelve el foco. |
| Video | MP4 local de un segundo reconocido en vista previa; aviso en ambos pasos, ningún botón submit, Close preview sin éxito de publicación y reapertura limpia. |
| Persistencia existente | La API y permisos de publicación no se modifican. Durante la detección del fallo de Next se observó una publicación real con texto y dos fotos, actualización del feed y persistencia al navegar. Véase el incidente siguiente. |

Se probaron ventanas de 390×844, 390×420, 760×600 y 1440×900. El editor mide 358 px en móvil y hasta 560 px en tablet/escritorio. En la ventana de poca altura ocupa como máximo 388 px, con pie visible y scroll interior; no se detectó desbordamiento horizontal.

## Incidente de prueba y limpieza

Durante la prueba de volver del editor de fotos al selector, Next activó un envío al reutilizarse como botón submit. Se creó la publicación «Borrador de revisión: fotos y texto.» con dos imágenes sintéticas en Demo User. Se informó al usuario y este autorizó retirarla. Se eliminó exclusivamente esa publicación reciente, identificada por autor y texto exactos, junto con sus dos imágenes. Home volvió a mostrar las publicaciones previas.

Al desconectar el cliente usado para la limpieza también se invalidaron las sesiones anteriores de Demo User. Se volvió a iniciar sesión en el navegador de revisión para completar las comprobaciones; otras sesiones demo necesitan acceder de nuevo.

Se corrigió la transición y se repitió con ratón y Enter en el proxy local. El registro del proxy contiene únicamente los tres envíos explícitos de texto usados para comprobar error y éxito; los cambios de pasos y Video no añaden envíos. No se hicieron más publicaciones reales.

## Límites y siguiente entrega

Las pruebas de errores de publicación y de fallos parciales de subida usan respuestas simuladas. No sustituyen una comprobación de producción con distintas cuentas, permisos y conectividad. El teclado virtual, áreas seguras y lectores de pantalla en teléfonos físicos siguen pendientes.

El registro del navegador mostró una diferencia inicial entre servidor y cliente en la fecha relativa de FeedPostCard («1m ago» frente a «2m ago»). Procede del cálculo existente con Date.now y queda anotada para H03, que modifica las tarjetas; no se detectó esa diferencia en el editor.

Actualización posterior: [H03](task-v21-h03-feed-cards-validation.md) comparte el momento de referencia del feed entre servidor y cliente; en su revisión ya no se capturaron errores de hidratación.

El bloqueo evita envíos simultáneos del editor. La API existente no proporciona una clave de idempotencia: si el servidor guarda un post pero se pierde su respuesta, un reintento posterior todavía puede duplicarlo. Tampoco se añade limpieza remota de archivos de un borrador abandonado después de una subida fallida; únicamente se liberan las vistas previas locales.

Se guardaron capturas de texto en escritorio, fotos en móvil y Video preview en móvil. Se cerraron las pestañas y los servidores temporales de aplicación y proxy, y se restauró el tamaño del navegador. Los datos de conexión y la configuración privada guardada no se modifican.

Siguiente unidad: **V21 H03 Tarjetas y acciones del feed**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
