# V23 H01 — Composición de Home y tarjeta de perfil

Estado: completada en local para composición y navegación de tarjeta; las demás funciones de Home siguen en sus tareas.

Se aprovecha la tarjeta real existente (portada de 64 px, avatar de 72 px superpuesto, identidad/ubicación y enlaces por propietario). Se corrige el límite de columnas: el HTML original tiene una columna con ancho máximo de 600 px hasta 960 px y tres columnas a partir de 961 px; la app mostraba los laterales desde 761 px. Ambos laterales se ocultan ahora hasta 960 px. El margen superior móvil pasa a 8 px, conservando 28 px desde 761 px.

Edit profile de la tarjeta conduce al perfil propio, como el controlador openProfile del prototipo, desde donde sigue disponible la edición existente. Sign in y Complete profile conservan sus destinos según el estado de sesión/alta. El nombre de tipo de cuenta School sustituye la etiqueta Training provider en esta tarjeta. Se mantienen los datos reales y no se inventa una empresa ocupadora para copiar el literal Weldoo de la demo.

En navegador sobre compilación optimizada: a 1440 px, contenedor de 1128 px con columnas 225/575/280 y dos separaciones de 24 px; a 960 px, una columna de 600 px y laterales ocultos; a 962 px vuelven tres columnas; a 390 px una columna del ancho completo. Sin desbordamiento horizontal en los cuatro casos. Edit profile llega al perfil público de Demo User; el enlace de logotipo devuelve a Home.

ESLint, TypeScript y compilación optimizada correctos. Evidencia: docs/assets/v23-h01/home-desktop-composition.jpg. La identidad por propietario y roles aprovecha el trabajo local anterior; esta tarea no crea perfiles ni modifica datos. Estado Open to work/Hiring se aborda en H02; editor móvil y botón flotante, en H13; invitaciones, en H11.
