# V23 P15 — Presentación móvil de cabecera, About y pestañas

Presentación implementada y verificada en local.

A 760 px o menos, cabecera y secciones sin radio/bordes laterales, espacio de 8 px y portada bajo la cabecera. Pestañas horizontales con desbordamiento solo dentro de la tira, texto sin comprimir y selección activa desplazada a la zona visible al cargar. Sobre 760 px recuperan tarjetas con radio; hasta 960 px una columna de 600 px y desde 961 px columnas de contenido y lateral. Ancho desktop total 1128 px, sin 32 px de margen interior heredado.

Eliminado Back to network, ausente en la v23. La portada usa la cámara superior derecha y el editor de cabecera un lápiz con nombre accesible; mantienen las acciones existentes y los pendientes de P01/P03. Campos de Experience/Education e institución a 16 px en móvil.

Comprobación real del prototipo móvil tras abrir My profile en su menú: tarjeta x=0, ancho=390, radio=0. Comprobación final de aplicación en 320, 390, 760, 761, 960, 961, 1440: documento igual al viewport, sin desbordamiento; radio 0 hasta 760 y 16 desde 761. Cards de Company/School a 320 también miden 320, sin desbordamiento. Courses activo a 320 queda visible con scrollLeft=182, sin mover la página horizontalmente. Campo Role de la prueba aislada recompilada: 16 px.

Pruebas de pestañas y portada, 120 casos de páginas y 12 de Activity pasan. TypeScript, lint dirigido, diff y build correctos. [Captura móvil](assets/v23-p15-mobile-profile.jpg).
