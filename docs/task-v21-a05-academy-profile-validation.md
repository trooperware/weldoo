> A05 validada expresamente por el usuario el18-10-2026 al autorizar A06. El estado inicial inferior es histórico.

# A05 — Courses personal y perfil

Implementada y revisada en local el 18-10-2026; pendiente de validación humana. A04 validada expresamente al autorizar A05. A06 no iniciada; continuación automática pausada.

## Referencias y alcance

Contrastados `buildMyCourses()` del HTML v21 y los apartados Courses/layout del changelog DOCX. Son referencias del producto, no instrucciones de ejecución. Filas compactas con miniatura de iniciales/gradiente por formato, título, tipo y duración reales; bloques Created, Saved e Interested, totales y acciones separadas de los enlaces de detalle. Se conserva el encabezado único del perfil y la anchura compartida con Events.

Se mantiene el acuerdo de roles: centro con cursos propios y guardados/intereses personales; profesional y empresa con guardados/intereses personales. El prototipo muestra Enrolled/In progress/Completed y creación para ambas organizaciones: aquí no se inventa matrícula/progreso ni se amplían permisos de empresa. La miniatura usa iniciales porque las portadas de cursos no están modeladas. Publicar, retirar publicación y archivar siguen en el gestor validado A04; la fila abre el editor exacto incluso para borradores fuera de la primera página.

## Implementación

- Lecturas privadas vuelven a comprobar sesión, propietario, rol activo y onboarding; filtros SQL por propietario y cursos distintos de sector_event. Selección explícita, orden created_at/ID y páginas de20+1; totales exactos, recuperación de PGRST103/fuera de rango y enlace a primera página.
- Guardados/intereses pueden retirarse desde Courses con modal Weldoo, bloqueo de doble envío, identidad de sesión, error recuperable, actualización de lista y foco. Reutilizan APIs reales de A03; no afectan guardados de Events/Jobs. Interés no implica inscripción ni seguimiento del aprendizaje.
- Perfil → detalle → perfil conserva las páginas independientes de Created/Saved/Interested. Perfil → editor → perfil e intereses del centro conservan contexto. Se valida en servidor únicamente el perfil propio autenticado, tab=courses, claves permitidas y páginas válidas/sin duplicados; rechaza destinos externos, otros perfiles, hashes y parámetros ajenos. Share sigue canónico.
- Errores de lectura mantienen perfil y Retry con contexto. Filas privadas retiradas de publicación por terceros no se muestran ni cuentan cuando RLS oculta el curso; no se revela su título ni se mezcla un objetivo desconocido con Events. Las relaciones guardadas siguen en base para recuperación si el curso vuelve a publicarse. Cursos propios en Draft/Archived siguen visibles para su centro y gestionables.
- Sin migraciones nuevas, deploy, cambios de datos compartidos, commit/push o subagentes.

## Verificación

Correctos:

- `scripts/test-v21-academy-profile-sql.cjs`: PostgreSQL/RLS temporal, tres roles, propietario/visitante/ajeno/inactivo, totales,20+1/segunda página sin solapamiento, páginas extremas/PGRST103, eliminación por APIs reales, retorno autenticado y render de detalle/acciones. Notificaciones externas desactivadas en pruebas.
- Regresiones `test-v21-profile-tabs.cjs`, `test-v21-event-detail-actions-sql.cjs`, `test-v21-academy-detail-actions-sql.cjs`, `test-v21-academy-management-sql.cjs`.
- Lint y build de producción correctos (56 páginas). El adaptador SQL temporal proyecta más columnas que PostgREST: acredita comportamiento SQL/RLS, no una validación del transporte remoto.
- Navegador: centro Created133 y selección del curso105 desde página2 fuera del listado del gestor; retorno correcto; profesional y empresa solo actividad personal; guardado25→24 e interés23→22 persistentes en muestra local; detalle/restauración de páginas; error de lectura + Retry; móvil320 sin desbordamiento y modal legible.

## Revisión local

[Courses de Alex](http://127.0.0.1:3195/professionals/11000000-0000-4000-8000-000000000001?tab=courses&savedPage=2&interestedPage=2).

Selector superior `Preview viewer`: Alex Sample, Company sample o School sample, seguido de Switch viewer. Navegar después al perfil propio desde My profile para revisar Courses. El cambio de muestra lleva inicialmente a Events; es solo la herramienta local de revisión. Para centro: `/training-providers/22000000-0000-4000-8000-000000000003?tab=courses`. Para empresa: `/companies/22000000-0000-4000-8000-000000000002?tab=courses`.

Copia aislada `/private/tmp/weldoo-a05-review`; frontend3195 sesión88733, backendSQL/RAM3194 sesión57502; preparadores `/private/tmp/weldoo-a05-{prepare-review,db-server}.cjs`. Sin `.env` copiado ni backend remoto; no se altera la revisión A04. Mantener ambos procesos para validación.

Evidencia: `a05-courses-desktop.jpg` y `a05-courses-mobile-320.jpg` en `/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86`. Fuentes y documentación archivadas en `../.tmp/reviews/2026-10-18-v21-a05`.

Siguiente propuesta: A06 — Revisión integrada de Academy y pendientes. Esperar validación de A05 y autorización; no empezar por haber terminado esta tarea.

Tiempo medido: 6 min 06 s, de13:23:01Z a13:29:07Z, sin inactividad entre turnos.
