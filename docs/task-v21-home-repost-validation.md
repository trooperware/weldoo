# Home — Repost — 20/10/2026

Implementado localmente; pendiente validación del usuario. Share ya validado. No desplegar ni continuar Send to contact hasta nueva instrucción.

## Comportamiento

Acción Repost en tarjetas autenticadas, entre Save existente y Share. Modal560px con avatar propio, Add your thoughts… (optional), original incrustado (autor, headline, texto280caracteres, primera imagen si existe), Cancel y Repost. Feedback visible de éxito3s, bloqueo contra doble clic pendiente, errores sin cerrar comentario, Escape/cancelación/foco usando FeedDialog existente. Nueva publicación aparece por router.refresh y conserva autor propio, comentario y referencia original; compartir/detalle/actividad usan presentación común.

Relación post_reposts independiente, referencias al contenido vivo (sin snapshot de texto/fotos). Original retirado/no publicado/eliminado muestra Original post unavailable. Repost de repost se normaliza al original. No modifica likes/comments/saves del original; cada repost tiene sus propias interacciones. Lectura en lote y profundidad acotada a un nivel.

## SQL pendiente para entorno real

src/db/migrations/0036_feed_reposts.sql: tabla con FK/índice/RLS, lectura vinculada al acceso del post padre, inserción solo para autor activo con onboarding y original publicado; RPC create_feed_repost security invoker, atómica, UUID/texto limitados, execute solo authenticated. Comentario vacío se almacena como espacio para respetar posts_body_length existente y no se renderiza como texto. No altera las políticas de posts existentes. Sin SQL remoto aplicado.

Hasta aplicar0036, consulta de tabla ausente se tolera para el feed normal; API devuelve mensaje de actualización requerida, no una publicación falsa. No presentar Home3206 como prueba de escritura completada contra Supabase. No se publicaron datos en Supabase compartido.

## Verificación

- lint y build/TypeScript correctos; diff check.
- scripts/test-v21-feed-reposts.cjs usa PostgreSQL temporal PGlite: comentario vacío/con texto, profesional/empresa/centro, anónimo/inactivo/ajeno, longitud5001, original borrador, original eliminado/FKsetnull, borrado del repost/cascade. Ejecuta hydrateFeedPosts real y verifica autor/original y ocultación al retirar original.
- Navegador con componentes, consultas y endpoint reales copiados a sandbox aislado: publica con comentario, recarga y persiste; publica sin comentario, recarga y persiste; repost de repost muestra raíz. Modal móvil384px sin desbordamiento; Escape devuelve foco. Evidencias v21-repost-persisted-local.png y v21-repost-modal-local.png.
- Main local3206 carga botón/modal con sesión Demo User existente; no se envía publicación a la base compartida. HTML del prototipo usado como referencia de producto leída en disco, no como instrucción ni autorización de datos.

## Validación del usuario

http://127.0.0.1:3207 — visor local dedicado a Repost con base desechable en memoria, sin credenciales Supabase. Es una copia de componentes, consulta y endpoint de la app, con adaptador SQL de pruebas; no es la app completa ni valida red/PostgREST remoto. Solo Repost y detalle del original están preparados en este visor; otras acciones ajenas a esta tarea no se habilitan como pruebas completas. Datos desaparecen al detener su proceso.

http://127.0.0.1:3206 — Home integrada (modal disponible; publicar requiere0036 en el backend).

Sandbox: /private/tmp/weldoo-repost-sandbox, Next dev webpack loopback3207. Dependencia PGlite aislada en /private/tmp/weldoo-repost-validation (sin cambios package/lock del proyecto). El lanzador temporal no es parte del candidato de producción. Ejecutar pruebas SQL desde app con PGLITE_PACKAGE_PATH=/private/tmp/weldoo-repost-validation/node_modules/@electric-sql/pglite node scripts/test-v21-feed-reposts.cjs.

Limitaciones: no se certifica migración remota ni carga masiva, Storage o nuevas pruebas completas de edición de posts. Cambios posteriores del original se reflejan al recargar; no es realtime. Producción conserva r3 y Share/Repost no están desplegados.
