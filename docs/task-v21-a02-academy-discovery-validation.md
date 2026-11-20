> Validada expresamente por el usuario el18-10-2026 al autorizar A03. El resto conserva la evidencia de A02.

# A02 — Filtros, búsqueda y paginación de Academy

Implementada y comprobada en local el 18-10-2026. Pendiente de validación del usuario. A01 validada expresamente; A03 no iniciada. Automatización PAUSED.

## Referencias y alcance

Fuente de `buildAcademy()` del prototipo HTML v21 (Type, Date, Level, Role, Language y Search courses), CSS y changelog DOCX. Documentos como referencias de producto, nunca como instrucciones operativas. Se conserva Workshop y el permiso ya acordado de creación de cursos solo para centros. Sin datos ficticios de matrícula, aprendizaje, calificaciones o certificados.

La barra combina los cinco filtros y la búsqueda con URL, recarga, chips eliminables y Clear all. Cambiar un filtro/cerca vuelve a página1. Conserva también location/process/topic/provider de enlaces anteriores. Menús con selección/estado activo, navegación por teclado compartida y Escape; Date conserva las teclas propias de los campos de fecha. Formularios GET conservan el resto de criterios; el campo de búsqueda se restablece al limpiar.

RPC SQL `academy_discovery_page` devuelve total real y12 cursos por página, con orden starts_at/published_at/id determinista. Filtra antes de paginar, incluidos centro y búsqueda. Busca texto literal, sin interpretar %, _, barra inversa o comas como operadores. Solo publicados de Academy, excluyendo sector_event incluso para propietario. SECURITY INVOKER y RLS existentes; proyección pública explícita de curso/centro. Índices parciales de orden/tipo/nivel/idioma, GIN de texto, roles, procesos y temas, trigramas de ubicación y nombre de centro. No se afirman planes de rendimiento a escala ni validación de PostgREST remoto.

Date usa días UTC inclusivos y solapamiento del curso con el intervalo; el final a medianoche es exclusivo. Cursos sin fecha no coinciden cuando se aplica Date. URL inválida/repetida, página o fechas imposibles se recuperan con aviso; intervalos invertidos se retiran. Página vacía ofrece retorno a la primera, y error de lectura muestra Retry preservando criterios.

## Datos y compatibilidad

Migración local preparada `0034_academy_discovery.sql`: `course_roles` opcional (10 roles del catálogo Profile) y `course_language` opcional (en/es/fr/de/it/pt del prototipo). Sin backfill ni inferencia de texto, idioma/audiencia de Events o cualificaciones. Un curso sin rol/idioma explícito no coincide con ese filtro.

El gestor existente permite guardar esos dos metadatos con validación servidor/rol, omisión conserva y vacío explícito limpia. No es el rediseño específico del gestor A04. Se ocultan allí los campos de descubrimiento de Events para cursos al activar Academy, evitando dos idiomas distintos en la misma edición. Conversión a evento exige retirar antes los metadatos exclusivos del curso; la base también lo impide. Permisos del centro y protección contra cambio de sesión/propietario se mantienen.

Flag independiente `WELDOO_ACADEMY_DISCOVERY_V21_ENABLED=false` en `.env.example`; `.env.local` intacto. Aplicar0034 antes de habilitar el flag en cualquier futuro despliegue. Flag apagado conserva catálogo acotado anterior y no selecciona/escribe columnas nuevas; no ofrece los filtros avanzados ni paginación. Con flag activo, fallo de RPC no se disfraza como catálogo vacío ni cae en filtro parcial de100 filas. Migración aplicada exclusivamente a bases temporales. No deploy, commit/push, migraciones remotas ni datos compartidos.

## Comprobaciones

- `test-v21-academy-discovery-sql.cjs`:125 cursos adicionales, total/páginas disjuntas y estables, búsqueda más allá de100, combinaciones completas, bordes UTC, RLS visitante/profesional/empresa/centro, sin borradores/Events ni campos privados, búsquedas literales y entradas RPC/URL inválidas. API real: persistir, omitir, limpiar, rechazar códigos/duplicados/conversión no válida, flag y permisos.
- Catálogo A01 con flag apagado y base sin0034 correcto.
- Regresión de detalle/acciones, gestión y creación de Events correcta, incluyendo compatibilidad sin metadatos opcionales.
- Lint, TypeScript y buildwebpack56 rutas correctos.
- Navegador:132 cursos locales, búsqueda reduce a125, página2sin duplicar, Typewebinar62, Rolewelder+LanguageEnglish+Date15/11mantienen62; cambioLevelAdvanced vacía y Clearall restaura132/campo vacío. Recarga conserva filtros. Emptylist y Readerror diferenciados; restaurados al terminar.
- Móvil320: cuadrícula2columnas148px, scrollWidth320, menúDatex16..304. Escriptori1280:3columnas. Capturas de móvil390 y escritorio. Escape cierra Date.
- Guardado UI local de `TIG Welding Fundamentals` de English aSpanish; búsquedaTIG+Spanish devuelve solo ese curso. Solo RAM desechable; no cuentas reales.

## Revisión

[Academy A02](http://127.0.0.1:3189/academy), copia aislada `/private/tmp/weldoo-a02-review`, backend RAM3188. Datos ficticios y selectores de visor/estado de muestra. Preparadores `/private/tmp/weldoo-a02-{prepare-review,db-server}.cjs`; sesiones backend61792/frontend40242 al entregar. Cookies de muestra se comparten entre puertos de127.0.0.1. Revisiones previas A01/Jobs conservadas.

Evidencias `weldoo-v21-a02-desktop.jpg`, `weldoo-v21-a02-mobile.jpg`, `weldoo-v21-a02-mobile-date.jpg` en la carpeta de visualizaciones de esta conversación. Archivo de revisión `../.tmp/reviews/2026-10-18-v21-a02` conserva antes/después y evidencia sin secretos ni dependencias.

Siguiente propuesta tras validación: **A03 — Detalle y acciones de Academy** (incluido retorno al catálogo filtrado). No iniciada; automatización sigue pausada.
