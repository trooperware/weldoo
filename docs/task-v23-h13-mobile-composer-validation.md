# V23 H13 — Botón flotante y editor de publicaciones a pantalla completa en móvil

Completada en local. A 760 px o menos se oculta el compositor de escritorio y aparece el botón flotante Create post de 56 px, a 16 px de la navegación inferior. Abre el editor a pantalla completa, con cierre a la izquierda, título, Post arriba a la derecha y herramientas Photo/Video abajo. El contador se oculta solo visualmente en móvil, conservando su descripción accesible y el límite de publicación. Por encima de 760 px se mantiene el editor de escritorio.

El modal se ajusta a visualViewport (altura y desplazamiento) y respeta zonas seguras. Apertura sincronizada del diálogo y enfoque dentro del mismo gesto para favorecer el teclado móvil; bloqueo de scroll y retorno del foco al cierre conservados.

Navegador: 390×844 ocupa exactamente el viewport y enfoca Post text; 390×420 mantiene Close, Post, Photo y Video dentro de la altura visible; 320×568 no desborda; a 760 aparece FAB y a 761 desaparece y vuelve el acceso de escritorio. Tamaño restaurado. Lint y compilación con TypeScript pasan. No se publica contenido. La apertura directa del selector y conservación del texto se completan en H14; vídeo sigue sujeto a H05. El teclado físico iOS/Android no se certifica con la simulación de altura del navegador.

![Editor a pantalla completa](assets/v23-h13/mobile-fullscreen-composer.jpg)
