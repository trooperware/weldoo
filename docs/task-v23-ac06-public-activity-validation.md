# V23 AC06 — Activity público y menú de categorías según el usuario visitado

Implementado y verificado en local. El propietario dispone de Posts, Comments, Reactions y Saved. Un visitante tiene Posts y solo Comments/Reactions cuando contienen actividad sobre originales publicados; Saved no aparece y su lectura se rechaza en servidor. Con solo Posts no se dibuja un menú vacío. La identidad y las rutas siguen al perfil visitado; los originales conservan su autor real y las interacciones corresponden al visitante.

Se refuerza la API para rechazar targetId duplicado, igual que filter/page ambiguos. Comprobado en PostgreSQL desechable para los tres roles y visitantes anónimos/con sesión: las cuatro combinaciones de categorías públicas, archivado, paginación, permisos y errores. También pasan los 12 casos de las páginas y las tres pruebas de composición.

Navegador: renovado el acceso local existente, Saved propio muestra contenido real sin datos ficticios; después se navega desde su autor a Activity público y Comments. Tres categorías públicas, sin Saved; autor del comentario y de la publicación diferenciados. No se modificó contenido compartido. Evidencias: assets/v23-ac05-saved-application.jpg y assets/v23-ac06-public-activity.jpg. La compilación integrada se comprueba en AC08.
