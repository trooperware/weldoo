# V23 J03 — Listado móvil de ofertas y filtros inferiores

Implementado y comprobado en desarrollo el 24/10/2026, sin despliegue de interfaz.

Referencia comprobada en el navegador a 390 × 844: búsqueda sobre fila horizontal de filtros, tarjetas blancas independientes y títulos multilínea. Los menús móviles se abren como panel inferior con fondo atenuado, opciones múltiples y Clear. Un diálogo nativo en el body evita que la fila con scroll recorte el panel, mantiene el foco y permite cerrarlo con Escape o tocando fuera. Se conserva la selección durante la navegación.

Comprobación real: Freelance deja una oferta y permanece marcado en el panel; Escape cierra el panel. A 390 px no hay desbordamiento horizontal; a 761 px vuelve la distribución de dos columnas 40/60, alineada con la navegación general. ESLint y TypeScript pasan. Evidencias: ../../.tmp/v23-jobs-review/j03-mobile-filter.png y j03-mobile-list.png.

La barra fija de candidatura y el detalle a pantalla completa corresponden a J08. La interfaz usa datos reales: antigüedad y salario pueden diferir de las muestras del HTML.
