# V21 E06 — Ajuste visual de My Events al prototipo v21

Estado: **validada por el usuario el 17 de octubre de 2026**. E07 — Composición y comportamiento de los filtros de Events autorizada a continuación en local.

No se ha realizado deploy, commit, push, migración remota ni escritura en datos compartidos. `.env.local` no se modifica. La previsualización usa una copia aislada y PostgreSQL temporal propios de E06; E05 conserva su copia anterior.

## Referencia y alcance

Se corrige el primer hallazgo de la [revisión de Events](review-v21-events-prototype-changelog.md): composición de `buildMyEvents`, `.invpage-card`, `.app-item`, títulos y acciones en el [HTML v21](../../prototype/weldoov21/weldoo-v21.html), líneas 338, 1528–1537 y 6356–6451. El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) exige la integración a toda la anchura bajo una sola cabecera de perfil y sin repetir la barra lateral.

La referencia procede del código y del documento leídos del disco. No se ha eludido la restricción del navegador sobre `file://` ni se afirma una comparación píxel a píxel entre dos capturas renderizadas. Las instrucciones y datos de demostración de los archivos se tratan como referencia, no como autorización para cambiar permisos.

## Composición

- Encabezado My Events, seguido de **Created → Saved → Interested**. Created aparece únicamente para el centro elegible, como en E04. Se mantiene Interested en lugar de Attending porque expresar interés no confirma una inscripción.
- Bloques con radio 12 px y padding 20/24 px en escritorio, 20/16 px en móvil. Títulos de sección de 14 px; separación de 18 px bajo la cabecera ya existente.
- Filas sin tarjetas interiores ni badges repetidos de Saved/Interested. Separador inferior, padding vertical 16 px, icono alternativo de calendario de 48 px, título de 14 px, fecha de 12,5 px y ubicación de 12 px en líneas separadas con iconos.
- El icono usa el color de marca sin inventar una portada. Se conservan las fechas UTC, rangos y modalidad Online de E05. No se añade soporte de imágenes a los eventos en esta unidad.
- Papelera a la derecha para retirar un guardado; icono de retirada para el interés. Los iconos son compactos, pero sus botones mantienen áreas de 44 × 44 px, nombre accesible, ayuda al pasar el cursor y foco visible.
- Created conserva Draft/Published/Archived y un acceso de edición mediante lápiz. El badge pasa bajo los metadatos en móvil para no estrechar el título. Create event se sitúa junto al encabezado Created. Los accesos generales de gestión/intereses quedan al pie de ese bloque.
- El enlace del título extiende su zona pulsable al contenido principal de la fila; fecha, ubicación y estado siguen expuestos por separado a tecnologías de asistencia. Las acciones tienen su propia zona y no abren el detalle.
- Jobs, Courses y People mantienen sus presentaciones existentes. No se modifica el formulario de creación, los filtros, el listado público ni el detalle de Events.

No se incorporan Show/Hide ni Delete definitivos del prototipo: el alcance actual de gestión sigue siendo archivo/esborrador reversible en E04. El lápiz representa edición, no eliminación ni un cambio de visibilidad. No se amplía la creación a empresas/profesionales.

## Recuentos reales

Saved, Interested y Created muestran el total de elementos accesibles de esa sección, no el número de filas de la página. Las consultas existentes de Events solicitan `count: exact` junto con sus 20 + 1 filas paginadas; no descargan todas las filas ni añaden consultas por evento.

Se mantienen la sesión/propietario, el filtro de tipo sector_event y el inner join sujeto a RLS de las relaciones personales. Un borrador de otro centro que no sea visible queda excluido también del total. El centro puede contar sus propios borradores/archivados. Los índices de propietario de saved_items, course_event_interests y course_events ya existen; no se añade una migración.

El total se mantiene incluso al abrir una página vacía y se actualiza al retirar una relación. Si el transporte devuelve un total nulo, se omite el número: no se sustituye por cero ni por la longitud de la página. Courses no solicita estos nuevos recuentos.

La petición con recuento exacto puede devolver `PGRST103` cuando el desplazamiento supera las filas disponibles; es el [error de rango de PostgREST](https://docs.postgrest.org/en/v16/references/errors.html). Para páginas posteriores, se recupera el total mediante una lectura de una sola fila con los mismos filtros y RLS, manteniendo vacía la página solicitada y disponible Previous. Un fallo de esa lectura sigue propagándose para Retry. El adaptador SQL reproduce esta respuesta; no se presenta una prueba remota de PostgREST como realizada.

## Verificación

- SQL/RLS y handlers reales: tres roles, totales de 26 en páginas con 20 y 6 filas, Created 27, orden de presentación, separación de cursos, retirada y restauración, total 25 tras retirar, recuperación de PGRST103 en páginas vacías de actividad/creados y total cero, borrador ajeno excluido y borrador propio incluido. Courses conserva sus consultas sin recuento.
- Regresión de pestañas P04 sobre el esquema base sin 0022: sesión/rol, actividad propia, separación Events/Courses, errores y aislamiento RLS correctos.
- Navegador: Saved/Interested pasan de 21 a 20 al retirar la última fila de página 2; error de retirada conserva la fila, reintento correcto, foco de sección tras éxito y Previous recupera las 20 filas sin cambiar la otra página. Escape devuelve el foco al botón.
- Detalle → Back to My Events conserva savedPage/interestedPage; edición del centro abre Private draft event y vuelve conservando también createdPage. Centro con Created → Saved → Interested; empresa sin creación; visitante sin pestañas ni actividad privada; cuenta sin actividad con Saved (0)/Interested (0).
- Profesional a 320, 390, 600, 768, 960 y 1280 px y centro a 320, 390, 600, 768 y 1280 px: sin desbordamiento horizontal; botones de acción medidos a 44 × 44 px. Capturas de escritorio/móvil y confirmación con error guardadas.
- Lint, TypeScript y compilación de producción correctos. Las rutas de revisión solo existen en la copia temporal. Las pruebas no certifican PostgREST remoto, teléfono físico ni carga a escala.

Los datos de muestra se restauran antes de entregar. La muestra final tiene una fila en Saved e Interested de página 2 para facilitar la comparación visual. La sección Created del centro tiene 44 elementos y cuatro en página 3; son datos temporales, no de producto.

## Validación del usuario

[Abrir E06](http://127.0.0.1:3167/professionals/11000000-0000-4000-8000-000000000001?tab=events&savedPage=2&interestedPage=2).

1. Revisar Saved/Interested en escritorio y móvil: filas, separación, fechas/ubicación y acciones a la derecha.
2. Abrir el detalle y volver; retirar un guardado o interés con confirmación y comprobar el total.
3. Seleccionar School sample en la barra temporal, pulsar Switch viewer y abrir su perfil → Events: revisar Created, estado, Create event y lápiz de edición.
4. Validar E06 antes de comenzar **E07 — Composición y comportamiento de los filtros de Events**. E07 no se implementa en esta entrega.

Scripts y evidencias archivados en `../.tmp/reviews/2026-10-17-v21-e06/`; capturas `weldoo-v21-e06-*.png` en el directorio de evidencias de esta conversación.
