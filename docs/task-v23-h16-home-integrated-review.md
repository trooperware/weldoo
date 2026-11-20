# V23 H16 — Validación completa de Home y feed

Revisión integrada realizada; pantalla completa pendiente de dependencias. No se anuncia Home como entrega terminada para el cliente.

Verificaciones acumuladas repetidas: 50 pruebas locales de V23 pasan (acceso, shell, identidad, publicación, acciones y comentarios). Se repiten en PostgreSQL temporal las suites reales de fotos sin texto, Repost y envío a contactos, incluidas las comprobaciones de tres roles y restricciones de acceso; todas pasan. La última compilación y TypeScript son correctos; lint de los componentes cambiados y diff check pasan. Los permisos SQL se prueban en una base desechable, no en datos compartidos.

Navegador: composición de Home, estado guardado, editor de texto y límite, selección/miniaturas, comentarios, Share, destino independiente, envío simulado, recuperación del feed, FAB y editor completo, conservación del texto, tarjetas y menús móviles. Guardados fuera del feed y opciones históricas quedan en Activity para su bloque AC. No se publican posts ni comentarios ni se envían mensajes de prueba a personas.

Pendientes que bloquean el cierre: H02 Hiring y estados de organización; H05 vídeo persistido; H08 migración Repost en la base conectada; H09 contenido real del portapapeles; H11 invitación por correo. Aceptación con sesiones reales de los tres roles y teclado físico se registra aparte. Véase v23-pending-items.md. La revisión continúa con P01 sin solicitar confirmación, por autorización del usuario.
