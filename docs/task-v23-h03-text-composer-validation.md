# V23 H03 — Editor de publicaciones de texto

Completada en local. Comparación directa con el prototipo v23 servido en 5502 y la aplicación compilada en 3207.

Se mantiene Create post, avatar, campo de texto, cierre y Post, sin añadir acciones. Se elimina el truncado automático a 1000 caracteres: el texto excedido permanece visible, el contador muestra 1001 / 1000 y Post queda desactivado, como en el prototipo. Se normalizan los saltos de línea recibidos por multipart para que el límite del servidor coincida con el del editor.

Navegador: vacío desactivado; texto multilínea habilitado; exceso desactivado; Escape devuelve el foco al acceso; reapertura vacía. No se han creado publicaciones reales. La publicación se comprueba mediante la ruta real con base de datos simulada: autor autenticado, texto y saltos, límite exacto, invitados, perfil suspendido/incompleto y fallo de guardado. Cinco pruebas pasan, además de lint y compilación completa con TypeScript.

La adaptación móvil completa y el cambio de medio se verifican en H13/H14. Aceptación externa y publicación en servidor fuera de esta validación local.

![Editor de texto](assets/v23-h03/text-composer.jpg)
