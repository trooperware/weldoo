# V23 H14 — Conservación del texto al cambiar entre texto, foto y vídeo

Completada en local. Photo/Video del editor móvil conservan el cuerpo compartido y abren directamente el selector del dispositivo dentro del mismo gesto. Ambos inputs permanecen montados dentro del diálogo para evitar depender de un montaje posterior o de elementos exteriores inertes. No se añaden controles para volver a texto que no existan en el prototipo.

Navegador a 390×844: borrador multilínea → Photo abre selector → PNG local → Next conserva texto exacto; Back y Next vuelven a conservarlo. Nuevo borrador → Video abre selector → MP4 local generado para la prueba → Next conserva texto. Cerrar y abrir un editor nuevo devuelve borrador vacío, sin arrastrar el anterior. Tamaño restaurado. Lint y build con TypeScript pasan.

Los archivos solo se previsualizaron mediante object URLs. No se subieron medios ni se publicaron posts; publicación de vídeo sigue pendiente en H05. La tarea valida conservación de borrador, sin atribuir al preview una capacidad de publicación inexistente.

![Texto conservado en el editor de fotos](assets/v23-h14/photo-carried-draft.jpg)
