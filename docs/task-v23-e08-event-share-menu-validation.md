# V23 E08 — Share event y copia del enlace

Se sustituye el modal genérico de copiar por el menú de tres opciones del prototipo: Copy link, Share in feed, Send to contact. Las dos últimas se mantienen desactivadas mientras se implementan en E09/E10; no confirman acciones inexistentes. Menú mediante portal, posición ajustada al viewport, cierre por Escape/exterior/scroll/resize, foco al abrir y devolución al disparador. Copy link copia la ruta canónica del evento sin returnTo ni filtros; mensaje de éxito solo tras resolver el portapapeles, y copia manual si falla.

Navegador aislado: las tres opciones presentes; a 390px panel entre x158–358 sin desbordar; Escape devuelve el foco a Share event. Copia real confirmada leyendo el portapapeles: http://127.0.0.1:3209/events/55000000-0000-4000-8000-000000000001. Sin mensajes ni publicaciones reales. Evidencia assets/v23-e08-share-menu.jpg. TypeScript, lint, compilación de producción y diff check correctos.
