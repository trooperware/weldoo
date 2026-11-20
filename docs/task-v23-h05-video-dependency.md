# V23 H05 — Selección y publicación de vídeo

Actualització30/10: dependència tècnica resolta en desenvolupament local. [Implementació, proves i activació pendent](task-v23-h05-video-persistence.md). El text inferior és l’auditoria històrica; PRO continua sense vídeo persistent fins a aplicar0071 i activar el flag.

Pendiente; auditoría realizada. El prototipo permite elegir vídeo, validarlo por tipo y tamaño (10 MB), previsualizarlo, añadir texto opcional y publicar una tarjeta con reproductor. No es solamente una previsualización.

La aplicación actual tiene selección y previsualización, pero carece de columna de vídeo, almacenamiento para vídeos, validación de publicación y presentación persistida en feed, repost y mensajes. La única política de medios encontrada es post-images (migración 0004); posts y sus tipos contienen imágenes, sin video_url. El botón actual Video Preview / Close preview es una limitación preexistente y no cumple V23.

Para cerrar: preparar persistencia y política de medios por propietario, verificar formatos/tamaño en servidor y almacenamiento, integrar reproducción en tarjetas y referencias compartidas y probar el circuito completo en un entorno con esa migración. No se ha aplicado ninguna migración al servidor compartido ni simulado una publicación de vídeo guardando solo el texto.

Se continúa con H06 por la instrucción del usuario. Esta tarea no se anuncia como terminada ni lista para cliente.
