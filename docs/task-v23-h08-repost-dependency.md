# V23 H08 — Repost con comentario opcional y publicación original

Interfaz local revisada; persistencia pendiente de migración 0036. La comprobación de solo lectura del esquema conectado devolvió HTTP 404, PGRST205 para post_reposts. No se ejecutó RPC de publicación ni migración remota.

El componente abre el original con autor, titular, texto y foto, permite comentario opcional, Cancel y Repost. La ruta usa create_feed_repost, operación atómica cuya migración normaliza repost de repost a raíz, limita autor activo y conserva la referencia viva. Ante ausencia de RPC devuelve error 503; no publica solo el comentario.

Se añadieron dos pruebas a test-v23-feed-actions: texto vacío/con comentario y errores de migración/original/permisos/invitado. Las seis pruebas del archivo pasan. En navegador aislado, un fallo de envío conserva el comentario; Cancel cierra. Inicialmente no se repitieron las pruebas SQL porque faltaba su dependencia temporal. Durante H10 se instaló PGlite exclusivamente en /private/tmp/weldoo-v23-db y se repitió test-v21-feed-reposts: pasa comentario opcional, raíz de repost, tres roles, anónimo/inactivo/ajeno, longitud, retirada del original y borrado. Esta validación local no habilita la base conectada.

Para cerrar en el entorno conectado: aplicar/verificar 0036 mediante el procedimiento de despliegue y aceptar publicación, recarga y retirada del original en un entorno de prueba. Se continúa con H09 por instrucción del usuario.
