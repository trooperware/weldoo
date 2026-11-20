# V21 B02 — Navegación móvil y transición del menú

Seguimiento: la transición final del menú y su destino My Activity se completan en [B03 local](task-v21-b03-my-activity-menu-validation.md), pendiente de validación del usuario. El texto siguiente conserva la revisión original de B02.

Fecha: 4 de octubre de 2026. Entorno: aplicación local, navegador integrado y cuenta demo profesional. Implementación y revisión local completadas; sin despliegue.

## Cambios

- El menú lateral usa un diálogo modal nativo. Al abrir recibe el foco; Tab y Shift+Tab recorren sus controles sin salir al contenido de detrás. Escape, el botón de cierre y tocar el fondo permiten cerrarlo, devolviendo el foco al avatar.
- Se mantiene el desplazamiento interno en pantallas de poca altura, se incorporan los márgenes de zona segura y se cierra el menú al pasar a escritorio. Se respeta la preferencia de reducir animaciones.
- Se conserva el acceso al perfil propio, guardados, Settings y Log out. Feed pasa a llamarse Home, como en la navegación principal.
- Se conserva Company dashboard para empresas. Los centros reciben Manage Academy y Academy interests, que ya existían en el menú de escritorio.
- El menú de escritorio admite flechas, Home y End. Escape devuelve el foco a su botón; salir del menú con el foco, navegar o cambiar de tamaño cierra el desplegable.
- La barra inferior conserva los cinco destinos, el estado activo y controles de al menos 47 px de altura. Su foco queda dentro de cada enlace para evitar recortes en los bordes de pantalla.
- El espacio reservado bajo el contenido y la vista móvil de notificaciones comparten la altura de la barra inferior, incluyendo la zona segura.
- Se corrige la vista móvil de notificaciones: estaba situada dentro de la cabecera con desenfoque, que condicionaba su posicionamiento fijo. Ahora se monta fuera de la cabecera y ocupa el espacio entre esta y la barra inferior. Recibe foco en Back, cierra con Escape o al navegar, y excluye del foco y de la lectura accesible el contenido de página que cubre.

La transición al menú definitivo continúa pendiente de My Activity y de los destinos equivalentes en el perfil. No se muestran accesos sin destino ni se retiran las entradas de gestión existentes. No se cambian permisos, consultas, acciones de cuenta ni lógica de contadores.

## Comprobaciones

| Comprobación | Resultado |
|---|---|
| ESLint | Correcto. |
| Compilación de producción y TypeScript | Correcto. |
| Revisión de diferencias | Sin errores de espacios. |
| Menú a 390 × 844 y 760 × 600 px | Diálogo visible, altura ajustada al viewport y accesos disponibles. Sin desbordamiento horizontal en la vista comprobada a 760 px. |
| Tab y Shift+Tab | Recorrido circular entre Close profile menu y Log out, con foco visible. |
| Escape, botón de cierre y fondo | Cierran el menú; el foco vuelve a My profile menu y se libera el bloqueo de desplazamiento. |
| Pantalla de 390 × 420 px | El cuerpo del menú se desplaza; llegar a Log out con el teclado lo hace visible dentro de la pantalla. |
| Cambio a 1024 px con el menú abierto | El diálogo se cierra; no queda bloqueado el desplazamiento. |
| Menú de escritorio | Flechas arriba/abajo, Home, End y Escape funcionan. My profile abre el perfil público de la cuenta demo. |
| Navegación | Network desde el menú y Events desde la barra inferior abren sus páginas y marcan la sección activa. My Jobs abre guardados y candidaturas existentes. |
| Salir con teclado | Enter en Log out ejecuta la acción existente y devuelve a Sign in. |
| Notificaciones a 390 × 844 px | Panel desde y=93 hasta y=784, coincidiendo con cabecera y barra inferior. Back recibe foco. Escape lo devuelve al botón de notificaciones. |
| Contenido cubierto | Se confirma el atributo inert y su exclusión del árbol de accesibilidad mientras notificaciones está abierta. |
| Notificaciones y navegación/tamaño | Navegar desde la barra inferior o pasar a escritorio cierra el panel y restablece el contenido. |
| Empresa y centro | Rutas de perfil según rol y enlaces de gestión revisados en código. Las páginas de gestión conservan sus comprobaciones de rol. |

Se restauró el tamaño habitual del navegador y se cerraron la pestaña y el servidor temporal. La prueba de salida cerró la sesión local de la cuenta demo. No se modificó la configuración guardada del acceso privado.

## Límites

Las pruebas interactivas usaron una cuenta profesional. El acceso real con cuentas de empresa y centro queda pendiente; aquí se verifican su construcción de enlaces y las protecciones existentes de las rutas.

El navegador de escritorio no reproduce una zona segura de teléfono ni su teclado virtual. El diseño incorpora env(safe-area-inset-top), env(safe-area-inset-bottom) y altura dinámica; la prueba de poca altura no sustituye la revisión en un teléfono físico.

La cuenta demo no tenía notificaciones sin leer. La actualización de badges entre dos usuarios continúa pendiente, como se registró en B01.

Siguiente unidad: **V21 H01 Composición de Home y tarjeta de perfil**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
