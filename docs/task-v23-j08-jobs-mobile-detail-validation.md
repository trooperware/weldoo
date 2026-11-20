# V23 J08 — Detalle móvil con barra fija de candidatura y guardado

Implementado y verificado en desarrollo el 24/10/2026. El panel del listado y la ruta directa usan un diálogo móvil a pantalla completa hasta 760 px. Flecha de retorno, bloqueo del fondo, cierre con Escape y recuperación de foco; a 761 px se cierra el diálogo y se recupera el desplazamiento de escritorio.

Apply now y Save permanecen fijos abajo, con área segura y espacio para leer el último contenido. Comprobado a 390 × 844: barra a y=765–844, texto final EN ISO 9606-1 visible al bajar, sin desbordamiento horizontal. Confirmación de candidatura accesible sobre el detalle; cancelar vuelve al detalle sin escribir. Ruta directa comprobada con un solo diálogo visible. ESLint y TypeScript correctos.

Capturas: ../../.tmp/v23-jobs-review/j08-mobile-bottom.png y j08-direct-mobile.png. Cambios locales, sin nuevo despliegue. Adjuntos siguen pendientes del recorrido J11.
