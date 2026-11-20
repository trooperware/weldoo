# V23 A28–A30 — My Courses

Validado localmente el 24/10/2026. No desplegado.

- Professional: Saved y Enrolled. Company/School: Created, Saved y Enrolled. Consultas limitadas al usuario autenticado; otro ownerId no autoriza acceso.
- Enrolled procede de inscripciones reales y muestra In progress/Completed según las lecciones actuales y el progreso privado. No se convierte interés en inscripción.
- Cursos creados: portada, modalidad, estado, edición en modal, ocultar/mostrar y confirmación de eliminación. Los ocultos conservan el estado previo, incluso al editar. Contenido y medios dejan de ser públicos.
- Saved: confirmación y retirada verificada (1 → 0). No elimina el curso original.
- SQL: permiso Company/School, rechazo de terceros, transacción, concurrencia, ocultación y eliminación en cascada. La edición de webinars conserva programa y ponentes antiguos no presentes en el formulario.
- Navegador: edición, ocultar/mostrar, cancelación de Delete, Save/Remove saved, retorno contextual y móvil 375 px (scrollWidth=375). Eliminación efectiva probada en base aislada, sin borrar la muestra visual del navegador.
- Pruebas: test-v23-course-authoring, test-v23-course-authoring-form, test-v23-my-courses-local, test-v23-learning-progress, test-v23-profile-tab-navigation, test-v23-lesson-content, test-v23-quiz. Lint y TypeScript correctos; compilación optimizada 75 páginas. La preparación del candidato vuelve a compilar la fuente final congelada.

0065 amplía la visibilidad existente para cursos; aplicada solo en local. Los objetos de Storage sin referencias quedan privados para su propietario; no se incorpora limpieza destructiva automática.

Academy queda revisada hasta A30 en desarrollo, con A14 parcial (certificado sin emisor/reglas) y A08/A09 pendientes de proveedor/sala real. No se presenta el bloque como aceptación completa de esas integraciones externas.
