# V23 A17–A27 — Creación y edición de cursos

Validado en desarrollo local el 24/10/2026. Sin despliegue ni cambios remotos.

- Company y School activas: creación, portadas y fotografías privadas, formulario por modalidad, público objetivo, agenda e instructores.
- Constructor: capítulos, lecciones y siete tipos de bloque; texto con P/H1/H2, vídeos, imágenes y preguntas con respuesta correcta.
- Preview saneada en servidor, progreso temporal y retorno conservando el constructor.
- Borradores incompletos privados y publicación transaccional con currículo. Identidad independiente por modalidad en creación, actualización del mismo curso al editar y rechazo de escritura concurrente.
- Modal desde Courses: lectura autenticada del propietario, recuperación de datos, cancelación y retorno a la lista actualizada. Móvil 375 px sin desbordamiento horizontal (343/343 px).
- SQL/RLS: creación Company/School, rechazo de otras cuentas, privacidad de borradores y contenido de autoría, rollback completo si el currículo falla, aislamiento respecto a Events y organizador inmutable.
- Pruebas: test-v23-course-authoring, test-v23-course-authoring-form, test-v23-course-assets, test-v23-lesson-images. TypeScript y lint de archivos modificados sin errores. Compilación optimizada: 75 páginas estáticas, sin errores; habrá compilación final tras A30.

Migraciones nuevas de este bloque: 0062 (medios de cursos), 0063 (imágenes de lecciones), 0064 (organización Company/School y autoría transaccional). Aplicadas únicamente en Supabase local.

Pendientes externos conservados: sala real de webinar (A08/A09) y emisión de certificado (A14). No se inventan URLs, emisor, acreditación ni cobros; Price es información del curso, sin checkout.

Evidencias locales: `.tmp/v23-academy-review/a17-create.png` hasta `a27-mobile-edit.png` en la raíz del workspace.
