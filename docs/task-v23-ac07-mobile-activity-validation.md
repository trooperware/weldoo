# V23 AC07 — Adaptación móvil de Activity sin recorte de contenido

Implementada y verificada en local. Ajustado el límite móvil para incluir 760px en tarjetas y acciones; desde 761px se recupera el borde redondeado. El menú pasa a filas flexibles en móvil y mantiene los 160px de columna desde 761px. Texto y comentarios largos conservan saltos y parten palabras largas.

Like/Comment usan la cuadrícula móvil 1fr/1fr/1fr/52px de la referencia y etiquetas visibles. La misma corrección restituye Like, Comment y Repost en Home móvil, pendiente detectado al revisar H15; Share conserva su icono. No se añaden acciones nuevas a Activity. Los campos de añadir/editar comentario usan 16px en móvil para evitar el zoom de entrada.

Compilación y TypeScript correctos, lint sin errores y diez pruebas existentes de tarjetas/acciones correctas. Reiniciado el servidor local con la compilación actual. Navegador, Activity público con comentarios e imágenes: anchuras 320/390/760/761/960/961/1440; scrollWidth siempre igual al viewport, tarjetas 320/390/600/420/420/477/644px. Radio 0 hasta 760px, 12px desde 761px; menú 160px en escritorio. Activity propio Saved: sus cuatro categorías están dentro de pantalla a 320/390/760/761px. Campo de comentario verificado a 16px en el entorno aislado; sin publicar comentarios reales. Restaurada la dimensión normal.

Evidencias: assets/v23-ac07-mobile-activity.jpg y assets/v23-ac07-mobile-comments.jpg.
