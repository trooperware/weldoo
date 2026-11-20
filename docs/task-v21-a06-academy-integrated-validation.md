# A06 — Revisión integrada de Academy y pendientes

Revisada y corregida en local el 18-10-2026; pendiente de validación humana. A05 aceptada expresamente al autorizar A06. No se ha iniciado otra entrega; automatización PAUSED.

[Comparación completa, cobertura y pendientes](review-v21-academy-prototype-changelog.md).

## Resultado

Revisados catálogo/filtros/páginas, cuatro formatos de curso, detalle/acciones, gestión e intereses del centro, Courses privado, visitante/tres roles/propiedad, navegación/recarga/contexto y responsive contra HTML v21 y changelog DOCX. Se mantienen los límites acordados: interés y guardado son reales, matrícula/progreso no se inventan; creación solo centro. No se afirma equivalencia total con las ampliaciones de aprendizaje del prototipo.

Corregido: enlace auxiliar no convierte presencial en Online (tarjeta+detalle); botón Create requiere estado activo; selección inválida del gestor recupera sección/página/returnTo. Nueva comprobaciónSQL de solo lectura para0034 y documentación de activación/rollback; sin nueva migración ni cambios remotos.

## Evidencia

- `scripts/test-v21-academy-integrated-sql.cjs`: mismo curso mediante APIs reales/SQL/RLS temporal desdeDraft a publicación, descubrimiento combinado, guardado/interés de profesional/empresa, revisión del centro, retirada pública y restauración conservando actividad. Render regresión de ubicación, permiso de creación y recuperación de contexto. Preflight0034 devuelve no-preparado antes y preparado después de aplicar solo en base desechable.
- A01–A05: catálogo legado, descubrimiento/filtros>100/UTC, detalle/acciones, gestión/idempotencia, Courses/perfil: todos correctos.
- Regresiones detalle/accionesEvents y pestañasperfil correctas. Lint/build56páginas correctos y diferencias sin errores de espacios.
- UI: búsqueda → presencialGirona con enlace auxiliar → retorno con búsqueda; visitante conserva curso/filtro alSignin. Catálogo de 132 datos ficticios; School ve Create course. A 320 px, 2 columnas de 148 px yDate legible; A 961 px, 3 columnas sin overflow. No llamadas a enlaces externos de registro/soporte.

Los tests temporales prueban SQL/RLS/render con adaptador local; no acreditan transporte/proyección PostgREST remoto, caché de esquema o rendimiento a 100000 usuarios. Ningún despliegue ni activación remota se ha hecho. `.env.local` intacto, sin push/commit/subagentes/datos compartidos.

## Revisión local

[Academy A06](http://127.0.0.1:3197/academy) · [Presencial con enlace auxiliar](http://127.0.0.1:3197/academy/aa010000-0000-4000-8000-000000000003?returnTo=%2Facademy%3Ftype%3Din_person_course) · [Courses del centro](http://127.0.0.1:3197/training-providers/22000000-0000-4000-8000-000000000003?tab=courses).

Muestra final School/Published. Selector superior permite cambiarAlex/Company/School/Visitor; Switch viewer lleva a Events y después se puede abrir Academy/perfil propio. Datos únicamente RAM. Cookies de visor compartidas entre puertos localhost. No se han reiniciado revisiones anteriores.

Copia `/private/tmp/weldoo-a06-review`, frontend3197 sesión24312; backendSQL/RAM3196 sesión63254. Preparadores `/private/tmp/weldoo-a06-{prepare-review,db-server}.cjs`. Flags Academy/Events v21 activados solo en copia sin .env. No detener estos procesos hasta validación.

Capturas `a06-academy-desktop.jpg`, `a06-academy-physical-detail.jpg`, `a06-academy-mobile-date.jpg` en `/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86`. Archivo `../.tmp/reviews/2026-10-18-v21-a06`.

## Siguiente paso

Esperar validación A06. El plan base propone después My Activity/Settings; si se prioriza mayor equivalencia del prototipo de Academy, ordenar sus ampliaciones según la matriz. No asignar aceptación ni comenzar automáticamente. Portadas/ficha ampliada, matrícula/acceso, editor/reproductor, progreso/quizzes, certificados y webinar integrado siguen pendientes, junto con valoraciones/estadísticas reales.

Tiempo medido: **4 min 47 s**, desde13:29:31Z a13:34:18Z; excluye inactividad entre turnos.
