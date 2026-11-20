# V23 P09 — Edición y presentación de Education & Certifications

Implementada en local. Pendiente migración 0041 y WELDOO_PROFILE_EDUCATION_V23_ENABLED.

Modal contrastado en navegador: Degree / Certificate, Institution con autocompleción o texto manual, Period libre; + Add education, retirar con ×, Cancel, Save changes. Lista propia Education & Certifications, ajena Education. Icono académico, textos guardados y orden original. Sin documentos, etiquetas de verificación o datos de ejemplo añadidos.

Persistencia por bloque mediante RPC del profesional activo autenticado; validación estricta de las tres claves en HTTP/SQL, incluidos límites y escrituras directas. Conserva otras competencias/certificaciones. No consulta la columna hasta activar rollout. Resultado validado antes de actualizar la lista. Dependencia de activación registrada sin modificar la base compartida.

Pruebas: dos casos HTTP/schema y SQL aislado real (orden, valores libres, retirada total, datos ajenos al bloque, permisos, rechazo de formas/tamaños inválidos). TypeScript, lint y build correctos. Navegador: alta, edición de tres campos, retirada de primera entrada y presentación de la segunda al guardar. [Captura](assets/v23-p09-isolated-education-editor.jpg).
