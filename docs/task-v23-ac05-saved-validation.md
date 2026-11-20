# V23 AC05 — Guardados privados en la sección Saved

Lectura privada verificada; acceso al guardado desde Home pendiente de resolver una inconsistencia del prototipo.

## Referencia comprobada en navegador

Los posts iniciales de Home tienen Like, Comment, Repost y Share, incluidos los del propio Demo User. Los generados al publicar tienen Like, Comment y Save. Se publicó texto simulado en el HTML local, se pulsó Save y se abrió My profile → Activity → Saved: aparecen las dos muestras iniciales más una tarjeta con campos undefined. toggleSave escribe name/role/time/text y Saved lee postAuthor/postAuthorRole/postTime/postText. No es una diferencia entre autor propio y ajeno. No se ha inventado una regla de sesión ni añadido un botón global para salvar esta contradicción.

## Comprobación de la aplicación

Se conserva el lector privado de Saved, con autor y contenido originales, imágenes y Like/Comment como en las tarjetas Activity. No se añade Remove ni un menú de opciones a estas tarjetas. Navegador: comprobado con dos publicaciones simuladas en el entorno aislado. La sesión del acceso privado de la aplicación caducó durante la pausa; no se confundió su pantalla de acceso con un resultado de Saved.

El script test-v23-activity-saved-sql.cjs ejecuta los POST/DELETE reales en PostgreSQL desechable para Professional, Company y School: guardar/quitar, duplicado idempotente, 10+2 resultados sin duplicados, exclusión de originales archivados, rechazo de Saved ajeno, imposibilidad de quitar el guardado de otro usuario, rechazo sin sesión y estado vacío. Se mantienen los originales. Resultado correcto; sin escrituras en la base compartida.

Evidencias: assets/v23-ac05-prototype-saved-inconsistency.jpg y assets/v23-ac05-saved-private.jpg. Los nuevos datos guardados en la demostración no se han copiado a la aplicación.
