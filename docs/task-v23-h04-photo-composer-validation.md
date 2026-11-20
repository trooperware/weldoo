# V23 H04 — Selección de fotografías, carrusel y publicación sin texto

Completada en local. Se elimina el carrusel del editor, ausente en el prototipo: la previsualización muestra una imagen o hasta tres miniaturas, sin nuevas acciones. El carrusel permanece en la tarjeta del feed.

Comprobado en ambos navegadores con tres PNG de prueba generados localmente: selección, Next, miniaturas, Post habilitado sin texto, vuelta con Back, eliminación por nombre y bloqueo de Next al eliminar la última imagen. La tarjeta existente cambia de Photo 1 of 3 a Photo 2 of 3 con su carrusel.

Cinco pruebas de la ruta real pasan con almacenamiento de datos simulado, incluida publicación solo con fotos, orden de imágenes, cuerpo vacío compatible con la restricción existente y rechazo de URLs inválidas o más de doce fotos. Lint y compilación con TypeScript pasan. No se subieron imágenes al almacenamiento compartido ni se publicaron mensajes de prueba. La subida y recuperación tras error conservan la implementación previamente verificada de V21.

El selector de archivos tuvo una espera prolongada. El intervalo sin actividad verificable entre el fin de la compilación (18:14:47 UTC) y la recuperación de la sesión (19:43:28 UTC) se registra aparte y se excluye del tiempo activo: 1 h 28 min 41 s. La llamada del selector informó por sí sola de 29 min 9 s; no se atribuye el resto a trabajo activo.

![Miniaturas sin acciones adicionales](assets/v23-h04/photo-preview.jpg)
