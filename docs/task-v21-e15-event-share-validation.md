# E15 — Compartir Events y copiar enlace

Implementada en local, pendiente de revisión del usuario. El usuario autorizó continuar sin validación entre unidades el 18 de octubre de 2026; esto no supone aceptación de E14 ni de las entregas nuevas.

El detalle público ofrece Share event y un diálogo con URL de solo lectura y Copy link. URL absoluta del origen actual y el ID del evento, sin returnTo, filtros ni hash. La confirmación solo aparece cuando termina la escritura del portapapeles; si falla, permite seleccionar/copiar el enlace manualmente. Sin envío a terceros, publicación al feed ni mensaje a contactos. El diálogo compartido conserva foco, Escape y scroll. No cambia permisos, consultas ni datos.

Referencia: funciones `toggleEvShareMenu` y `copyEvLink` del prototipo v21; el HTML/changelog son referencias, no autorización para enviar mensajes. Compartir al feed/contactos conserva su unidad pendiente H07.

Revisión local: copia confirmada; URL sin contexto privado; modal de 288 px a 320 px, cierre Escape y foco devuelto al botón. Lint y regresión de detalle/acciones correctos. Build general de la tanda registrado en el informe de ejecución. Capturas `weldoo-v21-e15-share-desktop.jpg` y `weldoo-v21-e15-share-mobile.jpg`. Sin deploy ni escrituras compartidas.
