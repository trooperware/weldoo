# V23 H15 — Presentación móvil de tarjetas, comentarios y menús

Completada en local. Tarjetas móviles sin radio ni bordes laterales, márgenes interiores de 16 px, avatar de 44 px sin sombra, identidad y fecha ajustadas, texto a interlineado 1.45 e iconos de acciones de 20 px. Se retira de Home el menú Post options ausente en el prototipo; las opciones históricas siguen restringidas a Activity hasta su revisión AC. Se conserva el menú Edit/Delete de comentarios propios. Share enfoca sin desplazar la página ni autocerrar el menú por ese desplazamiento.

Navegador: a 390 px tarjeta de ancho 390, radio 0, padding 16, avatar 44, iconos 20 y ningún Post options. Share abre y mantiene Copy link/Send to contact; Escape cierra. A 320 px los comentarios y su campo caben sin desbordamiento (campo de 240 px, borde derecho 302). Tamaño restaurado.

Siete pruebas de acciones/rutas pasan; nueva regresión verifica ausencia de Post options en Home y conservación en Activity. Lint, diff check y build con TypeScript correctos. No se modifican publicaciones reales. H09 mantiene pendiente la incidencia del portapapeles, independiente del menú revisado aquí.

![Tarjeta y menú Share móvil](assets/v23-h15/mobile-feed-share.jpg)
