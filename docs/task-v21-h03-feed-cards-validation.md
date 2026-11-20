# V21 H03 — Tarjetas y acciones del feed

Fecha: 4 de octubre de 2026. Implementación y revisión local completadas; sin despliegue.

## Cambios

- Autor con avatar de 48 px, nombre de 15 px, titular y fecha compactos. Texto de 15 px, interlineado de 1,3, tres líneas iniciales y expansión accesible; las URLs largas se ajustan al ancho.
- Fotos a todo el ancho, altura máxima de 420 px y carrusel con navegación, extremos desactivados, indicador de imagen actual y puntos con área de pulsación de 24 px. El índice visible se ajusta si cambia la cantidad de fotos.
- Contadores y fila social alineados con v21. Se mantienen Like, Comment y Save, con nombres accesibles cuando las etiquetas se ocultan por debajo de 900 px. Repost y Share quedan en H07.
- Menú de opciones recuperado en la cabecera: Edit/Delete en publicaciones propias, Report en las ajenas para usuarios autenticados. Se conservan las comprobaciones de permisos de las API existentes.
- Edición, confirmación de eliminación y denuncia utilizan diálogos nativos con título accesible, scroll interior, fondo inactivo, cierre con Escape fuera del envío y retorno del foco. La confirmación de retirar una foto devuelve el foco al diálogo de edición aunque desaparezca su botón original.
- Editar conserva todas las fotos posteriores a la primera. Reemplazar o retirar la primera ya no reduce por error la publicación completa a una sola foto ni recupera la foto retirada al guardar. La retirada afecta al borrador hasta guardar.
- Like, guardado, comentarios, edición y denuncia bloquean inmediatamente los envíos simultáneos de su operación. Los errores revierten las acciones optimistas o conservan los campos para reintentar. La denuncia confirma el éxito sin ofrecer un segundo envío.
- Nombre y avatar enlazan al autor. Empresas y centros resuelven su entidad mediante `owner_profile_id`, usan el identificador de esa entidad y prefieren su logo; si no se puede resolver una ruta, no se ofrece un enlace erróneo.
- Las fechas relativas utilizan un momento de referencia enviado con cada página del feed. Servidor y primera renderización del navegador comparten el cálculo, corrigiendo la diferencia de hidratación anotada en H02. Las fechas antiguas usan formato inglés y zona UTC.

## Comprobaciones

Se creó una página temporal con tres autores sintéticos y dos fotos locales. Un proxy de revisión interceptó **todas las escrituras a /api/**, devolvió primero un error 503 y después éxito, y guardó cambios exclusivamente en un archivo temporal. La página y las fotos se retiraron de la aplicación al terminar.

| Comprobación | Resultado |
|---|---|
| Like y Save | Estado optimista solo en la tarjeta elegida; primer error revierte el estado; reintento correcto. Recarga conserva cada estado en las fixtures. Las otras tarjetas no cambian. |
| Comentarios | Abrir enfoca el campo de la publicación correcta. Enter envía; el error conserva el texto; reintento añade un comentario y actualiza su contador. Recarga permite abrir y leer ese comentario en las fixtures. |
| Texto largo y carrusel | Expandir/contraer funciona; URL larga sin desbordamiento a 390 px. Segunda imagen visible, primera inactiva y navegación final desactivada. |
| Edición con varias fotos | Error conserva texto y retirada de la primera foto; reintento envía exactamente la segunda foto. Recarga confirma texto nuevo y URL de la segunda foto en las fixtures. |
| Eliminación | Diálogo muestra el texto y la advertencia permanente; Cancel cierra sin petición de eliminación. No se ejecutó una eliminación real. |
| Denuncia | Autor ajeno ofrece solo Report. Motivo y nota se conservan tras error; reintento muestra confirmación y retira Submit report, usando exclusivamente el proxy. |
| Teclado | Foco inicial en texto/motivo, Escape devuelve a Post options y restaura scroll exterior. Confirmación anidada mantiene el foco dentro de edición. ArrowDown/End recorren Edit/Delete; Escape cierra el menú. |
| Consulta real con cliente simulado | Empresa y centro con ID distinto del propietario enlazan a la entidad y usan su logo. Profesional enlaza a su perfil; autor ausente no recibe ruta. Permisos y estados corresponden a cada post; visitantes no pueden interactuar. |
| API real con cliente simulado | DELETE sin usuario devuelve 401; DELETE y PATCH de otro propietario devuelven 403. Ninguna de estas pruebas ejecuta una escritura. |
| Fechas | Límites de 59.999/60.000 y 119.999/120.000 ms, días, fecha antigua y fecha inválida comprobados sobre el formateador real. Todos los posts de una página comparten el momento de referencia. |
| Home con datos existentes | Revisión en lectura con Demo User: opciones propias, opción Report en tarjeta ajena corta sin recorte y enlaces de autor. Ancho de documento igual al de ventana: 390 y 1440 px; tarjetas de 358 y 575 px respectivamente. |
| Navegador | Sin errores de hidratación capturados en fixtures ni Home durante esta revisión. |
| Calidad | ESLint, TypeScript, compilación de producción y revisión de diferencias correctos. La compilación final no contiene la ruta temporal de revisión. |

## Evidencia y límites

Capturas guardadas:

- [Home escritorio con opciones propias](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h03-feed-desktop.png).
- [Home móvil con opciones propias](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h03-feed-mobile.png).

La persistencia tras recarga se comprobó con datos locales de revisión. No constituye una nueva prueba de escritura en Supabase con distintas cuentas. En esta entrega no se crearon, editaron, eliminaron ni denunciaron publicaciones compartidas, ni se modificaron sus likes, guardados o comentarios. La sustitución mediante subida real de una foto tampoco se ejercitó; se comprobó la retirada local y conservación de las fotos restantes.

La paginación, conservación de contexto al refrescar el feed, estados de carga/error y cierre integrado de Home corresponden a H04/H08. Las pruebas de teléfono físico y lector de pantalla siguen pendientes. No se cambian migraciones, permisos del servidor ni configuración privada.

Se cerraron la pestaña y los servidores temporales y se restauró el tamaño del navegador.

Siguiente unidad: **V21 H04 Carga progresiva y estados**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
