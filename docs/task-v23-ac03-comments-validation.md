# V23 AC03 — Comentarios en la sección Comments

Implementada y verificada en local.

Comments distingue el miembro que comenta de la autoría de la publicación original, conserva fecha/texto de cada comentario y lo coloca antes de los contadores. Varias acciones sobre un mismo post se presentan en una sola tarjeta con todos sus comentarios; no se pierden acciones ni se repite su control de comentarios. El perfil propio usa Your comment; el visitado usa Comment. Consulta limitada a comentarios y padres publicados.

Corregida sincronización: un snapshot nuevo de servidor sustituye datos sin desmontar las tarjetas y cerrar su hilo abierto. Las horas de render no provocan reinicios. Respuestas tardías de otra versión no se mezclan con el snapshot actual; paginación conserva deduplicación.

Cuatro pruebas nuevas de contexto/autoría, textos/orden, vacío y snapshots; tres pruebas existentes de propiedad pasan. Nueva suite SQL ejecuta PATCH/DELETE reales, refresca Comments, conserva autor/publicación y texto multilínea, actualiza 2→1, deniega retirar comentario ajeno y al retirar el último deja Comments vacío sin borrar el post.

Navegador aislado: edición actualiza la caja de Activity con el hilo abierto (dos menús propios visibles); retirada deja una caja, un menú y contador 1, manteniendo la publicación original. Estado conservado al recargar. Sin interacciones sobre datos compartidos. TypeScript, lint, diff y build correctos.

[Captura de la prueba aislada](assets/v23-ac03-isolated-comments.jpg).
