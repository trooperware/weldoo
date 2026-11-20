# V23 H06 — Tarjetas del feed y acciones Like, Comment, Repost y Share

Completada en local. Las tarjetas conservan las cuatro acciones del prototipo, en su orden. Se corrige la presentación: iconos sin etiquetas por debajo de 900 px y etiquetas junto a los iconos a partir de 900 px. Se mantienen los nombres accesibles, incluido Share, sin añadir acciones.

Navegador: Comment abre y enfoca el campo de su publicación; Repost abre la vista del original y permite cancelar; Share muestra exactamente Copy link y Send to contact y cierra con Escape. Comprobados iconos a 613 px y etiquetas a 1728 px; tamaño restaurado. No se han publicado comentarios ni reposts ni enviado mensajes reales.

Cuatro pruebas locales pasan sobre componentes y rutas reales con datos simulados: accesibilidad de las cuatro acciones, Like idempotente y aviso único al autor, retirada limitada al miembro autenticado, invitado y fallo de guardado. Lint y compilación con TypeScript correctos. Las verificaciones detalladas de cada diálogo siguen en H07–H10.

Tiempo: 182 s del primer tramo (19:46:22–19:49:24 UTC) más 37 s de revisión final (19:56:05–19:56:42 UTC), total 3 min 39 s. El intervalo entre turnos queda excluido.

![Acciones y menú Share](assets/v23-h06/feed-actions.jpg)
