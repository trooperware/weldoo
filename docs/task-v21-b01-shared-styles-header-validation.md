# V21 B01 — Estilos compartidos y cabecera

Fecha: 4 de octubre de 2026. Entorno: aplicación local en desarrollo, con datos del entorno Supabase configurado y cuenta de demostración. Implementación y revisión local completadas; sin despliegue.

## Cambios

- Se conservan Albert Sans, colores, radios de tarjetas y sombras existentes, que ya coinciden con el prototipo v21.
- Se centralizan altura de cabecera de 64 px, anchura máxima de 1200 px, altura de campos de 42 px y radio de campos de 10 px.
- La cabecera usa una columna central flexible en tablet y columnas laterales simétricas desde 1024 px. Los accesos de mensajes, notificaciones y perfil conservan espacio propio.
- Los enlaces principales tienen espaciado compacto en tablet, texto sin salto de línea y estado activo para la sección actual.
- Mensajes y notificaciones comparten estilo de control circular de 38 px. La clase está en la capa de componentes para respetar las utilidades de visibilidad móvil/escritorio.
- Se unifican etiquetas, bordes, tipografía y estados de foco/desactivado de Input, Select y Textarea. El borde declarado de 1,5 px puede redondearse a 1 px en el navegador según la densidad de píxeles.
- Los enlaces y controles disponen de foco visible por teclado, respetando los estilos específicos de cada componente.

No se cambian consultas, permisos, rutas, suscripciones, cálculo de contadores ni el modelo de datos. La barra informativa de despliegue existente se mantiene por encima de la cabecera de 64 px.

## Comprobaciones

| Comprobación | Resultado |
|---|---|
| ESLint | Correcto. |
| Compilación de producción y TypeScript | Correcto. |
| Revisión de diferencias | Sin errores de espacios. |
| Home como visitante y con sesión | Cabecera y accesos visibles. |
| Home a 390, 768 y 1440 px; Network a 390, 768 y 1024 px | Sin desbordamiento horizontal en las vistas comprobadas. Navegación completa en tablet; un solo acceso visible de notificaciones según tamaño. |
| Navegación principal | Se conservan los cinco destinos. Home y Network muestran su estado activo tras navegar. |
| Mensajes | El acceso abre el inbox real; la cuenta demo muestra cero conversaciones. |
| Notificaciones | Desplegable de escritorio y vista móvil se abren. Estado vacío real; marcar todo como leído está desactivado. |
| Perfil | El menú se abre y cierra el desplegable de notificaciones. Sus accesos actuales se mantienen. |
| Detalle de profesional | Cabecera, tarjetas y acciones revisadas visualmente en el perfil de la cuenta demo. |
| Guía de componentes | Input y Select de 42 px, campos con radio de 10 px y Albert Sans; foco visible al navegar por teclado. |

La revisión visual se realizó en el navegador integrado. Se restauró su tamaño habitual y se cerraron el navegador temporal y el servidor de revisión. La contraseña temporal usada para el acceso privado solo afectó al proceso local; no se modificó la configuración guardada.

## Límites y siguiente entrega

La cuenta demo no tiene mensajes ni notificaciones sin leer. No se ha probado la aparición, actualización en tiempo real y lectura de badges entre dos usuarios. La lógica existente sigue intacta; esta comprobación debe incorporarse a la validación transversal de mensajes y notificaciones.

La revisión de drawer, barra inferior, cierre con teclado y zona segura corresponde a B02. La composición de Home, incluyendo Invite members, corresponde a H01. La captura de B01 todavía muestra los laterales anteriores de Home.

Siguiente unidad: **V21 B02 Navegación móvil y transición del menú**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
