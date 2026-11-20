# V23 B02 — Barra de navegación inferior móvil

Estado: implementación local.

La barra conserva exactamente Home, Network, Events, Jobs y Academy. Messages permanece en cabecera. Se igualan los controles a la referencia: altura total 58 px más área segura inferior, enlaces de 50 px, iconos de 24 px, texto de 10,5 px, espaciado de 4 px y relleno de icono seleccionado. Se reserva margen bajo el contenido para evitar que la barra tape el final.

El paso móvil/escritorio del shell queda unificado a 760/761 px. Se ajustan conjuntamente las clases de visibilidad y los observadores de redimensionado de menús, drawer y notificaciones para evitar controles duplicados o overlays móviles que sobrevivan al cambio. No se cambia el contenido de esos menús en B02. Se añade viewport-fit=cover al layout general para que las áreas seguras funcionen fuera de autenticación.

En desarrollo se verificaron Network, Events, Jobs y Academy. El indicador de herramientas de desarrollo interceptó el clic Home; la comprobación completa de los cinco destinos se realiza sobre la compilación optimizada, que no incluye ese indicador. No se atribuye el fallo a la navegación ni se considera verificado un clic interceptado.

Cierre: ESLint, TypeScript y compilación optimizada correctos. En producción local, barra de 58 px efectivos (sin área segura), los cinco enlaces completan su transición y activan su pestaña. A 320 y 760 px aparece solo navegación móvil; a 762 px aparece solo escritorio. Sin desbordamiento horizontal en los tres tamaños ni errores de consola de la pestaña final. Evidencia: docs/assets/v23-b02/mobile-home-navigation.jpg. Los estilos globales correctos se verificaron en la compilación final, evitando una hoja de desarrollo almacenada de una compilación anterior.
