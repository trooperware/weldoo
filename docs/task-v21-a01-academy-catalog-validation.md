> Validada expresamente por el usuario el18-10-2026 al autorizar A02. El resto conserva la evidencia y alcance de la entrega A01.

# A01 — Composición y catálogo de Academy

Implementada en local; pendiente de validación del usuario. Jobs J01–J09 validados explícitamente por el usuario el18-10-2026. Autorización actual: solo A01; volver a validar entre entregas. Automatización permanece PAUSED y A02 no iniciada.

## Alcance y referencia

HTML v21 buildAcademy/course-grid/course-card y CSS layout-2col: lateral225px, separación24px, tres tarjetas por fila por encima960px y dos hasta960px; móvil separación8px/bordes8px. Changelog: pestaña Courses en perfil y navegación propia se trabajan después; el catálogo/detalle anterior de Academy es referencia, sin simular matrícula ni aprendizaje.

La página usa el lateral de perfil ya compartido con Network (sin alterar su comportamiento por defecto), con identidad y enlaces reales o invitación a iniciar sesión para visitante. Cuadrícula ajustada a los puntos del prototipo, hero16:9 con ilustración SVG escalable, tonos/insignias de tipo/nivel y títulos largos legibles. Insignias se recolocan en varias líneas cuando falta espacio. Descripción dos líneas, duración/localización legibles y View course44px con nombre accesible único. No se inventan puntuaciones, asistentes ni imágenes de cursos que no existen en el modelo.

El catálogo solo muestra cursos/webinars/talleres publicados, excluyendo sector_event en servidor aunque una URL solicite ese tipo. Type ahora navega por URL y consulta real, en lugar de filtrar una copia local que se perdía al recargar; conserva filtros existentes y permite retirar tipo/limpiar. Workshop conserva identidad separada. Create course enlaza al gestor existente solo para centro con onboarding completo, sin ampliar permisos a empresas. Estado de error recuperable con Retry/contexto y vacío con recuperación. Fechas de tarjetas en UTC y alternativa Date TBC.

## Verificación

Lint y buildwebpack de producción correctos. test-v21-academy-catalog-sql.cjs con PostgreSQL/RLS real: visitantes/profesional/empresa/centro, exclusión de Events y borradores propios, filtros existentes tipo/nivel, relación de centro, URL duplicada/malformada, enlaces, error y límite100. Regresión test-v21-event-detail-actions-sql.cjs correcta. Adaptador SQL local no sustituye una comprobación de transporte PostgREST real.

Navegador: siete cursos ficticios, tres columnas1280; dos960 y tres961; dos columnas390/320 sin overflow. Menú Type entre16 y304px a320, selección Webinar deja dos elementos tras recarga; View course abre el detalle existente correcto. Centro ve Create course; empresa no. Error de lectura conserva Retry?type=webinar, vacío permite limpiar y datos restaurados. Capturas A01 desktop/mobile/mobile-320. Cuatro fuentes ejecutables iguales entre main y copia.

## Revisión y límites de esta entrega

[Academy local](http://127.0.0.1:3187/academy). Copia /private/tmp/weldoo-a01-review y baseRAM3186 separadas de Jobs3185/3184, que se conservan. Preparadores /private/tmp/weldoo-a01-{prepare-review,db-server}.cjs; solo datos ficticios, notificaciones/realtime bloqueados y ninguna copia de .env. Sin migración, commit, push, deploy ni datos compartidos.

A02 pendiente: composición completa Type/Date/Level/Role/Language/búsqueda, datos necesarios y consulta/paginación real a escala. A01 conserva el límite existente100 e indica cursos mostrados y aviso al alcanzarlo; no declara un total global completo. A03 pendiente: detalle y retorno al catálogo filtrado, acciones y estados reales; la navegación aquí se comprueba hasta abrir el detalle existente, que no se ha rediseñado. Portadas reales, creación específica, Courses privado y aprendizaje tienen sus unidades posteriores. No comenzar hasta validación/autorización del usuario.
