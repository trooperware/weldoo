# V21 H01 — Composición de Home y tarjeta de perfil

Fecha: 4 de octubre de 2026. Entorno: aplicación local, navegador integrado, visitante y cuenta demo profesional. Implementación y revisión local completadas; sin despliegue.

## Cambios

- Home muestra perfil a la izquierda, publicaciones en el centro e Invite members a la derecha. Se retiran las sugerencias derivadas de autores del feed, los eventos fijos y los filtros ocultos anteriores.
- En escritorio el contenedor mide hasta 1128 px, con columnas laterales de 225 y 280 px y separación de 24 px. Se conserva el umbral de escritorio de la aplicación, 1024 px. Por debajo, ambos laterales se ocultan y la columna central tiene un máximo de 600 px.
- La tarjeta de perfil usa avatar circular de 72 px, cubierta de 64 px y las medidas de texto, separación y edición de v21. Nombre, titular, ubicación, avatar y tipo proceden de la sesión real. El nombre enlaza al perfil público resuelto para la cuenta.
- Edit profile conserva el destino del rol: /profile/edit, /company/edit o /training-provider/edit. Las cuentas sin onboarding completado muestran Complete profile y enlazan a /onboarding, también en el centro, antes de ofrecer el editor de publicaciones.
- Los campos vacíos o con espacios reciben un texto de reserva. Los textos largos pueden partirse dentro de la tarjeta. Cuando falta avatar, se muestra la inicial.
- Para visitantes se muestra una bienvenida y acceso a Sign in, sin presentar datos de un perfil inexistente. Se conserva la lectura del feed y el bloque Join the feed.
- Invite members sigue la tarjeta del prototipo, con campo y botón desactivados y el aviso visible «Invitations will be available soon». No tiene formulario de envío, servicio de correo ni mensaje de éxito.
- Los laterales se fijan 16 px por debajo de la cabecera completa, incluida la barra informativa de despliegue.

Se conservan getFeedPage, la clave de actualización y FeedList. No se modifica la carga progresiva, las publicaciones, sus acciones ni el acceso a datos. El detalle visual del editor y de las tarjetas se resuelve en H02 y H03.

## Comprobaciones

| Comprobación | Resultado |
|---|---|
| ESLint | Correcto. |
| Compilación de producción y TypeScript | Correcto. |
| Revisión de diferencias | Sin errores de espacios. |
| Visitante, 1440 px | Bienvenida, Join the feed, publicaciones reales e invitación no disponible. |
| Cuenta demo profesional | Nombre, titular y ubicación coinciden con el formulario real de edición. Avatar de inicial de 72 px y destino público de la cuenta correctos. |
| Edit profile | Abre /profile/edit con los datos existentes. No se guardan cambios de perfil. |
| Invitación | Campo y botón desactivados; aviso de disponibilidad presente. No se envían correos ni se recopilan direcciones. |
| Scroll en escritorio | Los laterales quedan a y=109 y la cabecera termina a y=93; mantienen 16 px de separación. |
| Contenido anterior | Sugerencias, eventos fijos y filtros ocultos retirados del código de Home. |

Medidas de Home con sesión:

| Ventana | Columnas | Ancho central | Desbordamiento horizontal |
|---|---|---|---|
| 390 px | Una; laterales ocultos | 358 px | No. |
| 760 px | Una; laterales ocultos | 600 px | No. |
| 1024 px | 225 / 431 / 280 px | 431 px | No. |
| 1440 px | 225 / 575 / 280 px | 575 px | No. |

La composición de escritorio se contrastó con las medidas y estilos de layout-3col, sidebarHTML y la tarjeta Invite members del prototipo v21. Se guardaron capturas de escritorio y móvil. Se restauró el tamaño del navegador y se cerraron la pestaña y el servidor temporal, sin modificar la configuración guardada del acceso privado.

## Límites y siguiente entrega

Los estados de perfil incompleto, textos vacíos y feed sin publicaciones se revisaron en código. El entorno real tenía publicaciones y la cuenta demo ya tenía onboarding completado; no se alteraron datos para provocar esos estados. El estado No posts yet de FeedList permanece disponible.

Las rutas de edición de empresa y centro se conservan, pero no se probaron con esas cuentas en esta entrega. La prueba interactiva usó el perfil profesional.

La invitación funcional corresponde a H05. Se mantiene desactivada hasta definir su canal y completar envío, validación y errores reales.

Siguiente unidad: **V21 H02 Editor de publicaciones y medios**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
