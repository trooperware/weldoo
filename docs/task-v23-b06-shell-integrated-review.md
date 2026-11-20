# V23 B06 — Validación de cabecera, menús y navegación por rol

Estado: revisión integrada realizada; cierre completo pendiente de Marketplace en B01/B04.

Se comprueban conjuntamente los cambios de navegación y autenticación: 30 pruebas automatizadas correctas. Las cinco pruebas nuevas de shell renderizan los componentes reales para Professional, Company y School, validan el destino público propio, las acciones My profile/Settings/Log out sin My Activity, las rutas comunes y la barra móvil. También cubren visitante sin menú autenticado y la conservación de la pantalla cuando fallan contadores. Se usan clientes sustituidos por dobles; no se crean cuentas de empresa o School para estas pruebas.

En la compilación final, navegador con perfil profesional real de prueba: menú de escritorio y drawer móvil contienen las tres acciones disponibles y el titular real. La navegación de los cinco destinos y los límites móvil/escritorio se verificaron en B01/B02; cierre real de sesión y destinas de perfil/Settings en B03/B04. Se conservan sus evidencias y no se contabilizan esas pruebas como nuevas altas o aceptación del cliente.

La compilación optimizada, TypeScript y ESLint pasaron con los últimos cambios de B05. La matriz de roles es una validación de componentes con datos controlados; la sesión de navegador disponible en esta revisión es Professional. La aceptación con sesiones reales de Company y School queda pendiente para el cierre por rol. Marketplace no se declara disponible ni se añade un acceso sin destino.

Evidencia: docs/assets/v23-b06/production-desktop-profile-menu.jpg y production-mobile-profile-drawer.jpg. La cabecera completa no se anuncia al cliente como cerrada hasta conectar Marketplace y completar la aceptación por rol.
