# V23 B01 — Cabecera y navegación de escritorio

Estado: base disponible revisada y ajustada; cierre pendiente del destino Marketplace (MK01).

Se aprovecha la cabecera existente de 64 px y se igualan la icona de Network y el interlineado de las píldoras con el HTML original. En navegador, sesión demo existente y navegación completada en cada transición: Home, Network, Events, Jobs y Academy llegan a sus rutas y activan únicamente su pestaña mediante aria-current. No se confunde un clic pendiente con una navegación terminada.

El prototipo incluye también Marketplace. No existe aún ruta, componente o modelo de producto en la aplicación. El plan ya prevé conectar este destino al implementar MK01, y prohíbe dar por cerrado un acceso inexistente. No se incorpora una ruta de error ni un botón sin comportamiento. Se mantiene esta dependencia hasta completar Marketplace.

Evidencia: docs/assets/v23-b01/desktop-header-home.jpg. ESLint y revisión de espacios correctos. La compilación conjunta de la base de navegación se realizará al cerrar los ajustes móviles de B02; la evidencia actual corresponde al servidor de desarrollo local.

Compilación conjunta B01/B02 completada correctamente. B02 verificó también la aparición de navegación de escritorio a partir del límite superior móvil.
