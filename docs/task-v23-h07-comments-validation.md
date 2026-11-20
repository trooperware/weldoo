# V23 H07 — Comentarios, despliegue, edición y eliminación de comentarios propios

Completada en local. Se conserva la interfaz v23: despliegue por contador/Comment, campo con envío por Enter y salto con Shift+Enter, Show all, menú propio Edit/Delete y edición Save/Cancel. Se corrige el cierre del menú al pulsar fuera o Escape y el enfoque de la edición al final del texto.

Navegador en 3207: apertura y carga de todos los comentarios existentes. Navegador en proxy aislado 3208: cinco comentarios simulados, solo el propio con menú; cierre exterior; edición enfocada al final; Cancel conserva el original; Save actualiza el texto; Delete retira el comentario y baja el contador de 5 a 4. El proxy bloquea toda escritura compartida; las dos operaciones solo alteraron memoria local. Envío fallido mantiene el borrador multilínea y vuelve a permitir editar. No se han modificado comentarios reales.

Tres pruebas sobre la ruta real con datos simulados verifican autor, invitado, comentario ajeno/inexistente, edición/borrado propio, texto vacío y fallos de almacenamiento. Lint y compilación con TypeScript pasan. Se mantiene la consulta existente de Show all; la paginación de conversaciones grandes será una mejora de escala futura, sin añadir controles fuera del prototipo.

![Edición verificada con comentario simulado](assets/v23-h07/isolated-comment-edit.jpg)
