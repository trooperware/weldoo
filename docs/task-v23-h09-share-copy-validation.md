# V23 H09 — Share y copia del enlace de una publicación

Parcial; incidencia de portapapeles pendiente. Se mantiene Share con Copy link y Send to contact. Se elimina el botón Close de la confirmación, ausente en v23; éxito desaparece automáticamente y el enlace manual sigue disponible si Clipboard API falla. Lint y compilación con TypeScript pasan.

Navegador: Copy link cierra el menú, devuelve foco a Share y muestra Link copied to clipboard. Sin embargo, la lectura del portapapeles y su pegado en un borrador devolvieron una URL anterior del prototipo (5502/#post-1), no la URL /posts/UUID esperada. El borrador se cerró sin publicar. No se afirma copia correcta a partir de la confirmación: queda por distinguir un problema del navegador integrado de un fallo de copia.

La implementación construye la URL con el origen actual y /posts/UUID. La página independiente 3207/posts/245e0f1c-8443-4ce9-9572-45f53b326bfc se abrió directamente y mostró Beach basket de Demo User. Esto verifica el destino, pero no resuelve el contenido real copiado. No se han compartido datos con terceros ni cambiado publicaciones.

![Confirmación observada; copia pendiente de aceptación](assets/v23-h09/copy-link-confirmation.jpg)
