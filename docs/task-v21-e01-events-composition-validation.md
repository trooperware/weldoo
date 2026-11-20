# V21 E01 — Composición y tarjetas de Events

Estado: **implementada y revisada en local; validada por el usuario el 17 de octubre de 2026**. El usuario validó B03 y autorizó E01 el 17 de octubre de 2026. El usuario validó E01 y autorizó E02 en local.

No se ha hecho deploy, commit, push, migración remota ni escritura en datos compartidos.

## Referencias y alcance

- Prototipo `prototype/weldoov21/weldoo-v21.html`: `buildEvents`, `.layout-2col`, `.ev-card`, `.ev-img`, `.ev-body`, etiquetas y botón al detalle; reglas de 960/600 px.
- Changelog `prototype/weldoov21/weldoo-v21-changelog.docx`: referencia a Events listing/detail y reorganización de las pestañas del perfil. La retirada de la tarjeta de perfil duplicada corresponde a las pestañas del perfil, no al listado general de Events. La geometría concreta procede del HTML.
- Referencia leída en los archivos. El navegador de revisión bloquea `file://`; no se ha eludido esa restricción. No se presenta esta comparación como una nueva captura renderizada del prototipo.

Se adapta `/events`; se conserva la consulta publicada de `sector_event`, sus relaciones, el límite existente de 100 y los permisos. El contador indica eventos **mostrados**, evitando presentar la muestra limitada como un total global. Sin nuevas políticas, permisos, campos o migraciones.

## Cambios

- Contenedor de 1.128 px, columna lateral de 225 px y separación de 24 px. Se reutiliza la tarjeta de perfil ya revisada en Network: avatar circular, enlace al perfil propio y edición por rol; bienvenida para visitante.
- Tres columnas por encima de 960 px; dos hasta 960 px, con máximo de 600 px para la columna de contenido. En móvil: separación y radios de 8 px. Banner 16:10, cuerpo y tipografía del prototipo; títulos y ubicaciones largos se ajustan sin recorte.
- Nombre y logo del **centro organizador**, enlazados al ID de su entidad pública. Si falta/falla el logo se muestra su inicial; si no se puede leer la entidad, Organizer TBC sin enlace inventado.
- El modelo `course_events` no contiene banner. Se conserva la ilustración SVG alternativa, con tema estable por ID. No se convierten los logos en fotos del evento ni se añaden imágenes o datos demo a producción.
- Toda la tarjeta, el título y View details llevan al detalle real. El organizador tiene su enlace independiente. Se retira el menú sin acción. Enlaces principales de 44 px y filtros móviles de 44 px; foco, teclado y movimiento reducido conservados.
- Fechas válidas, intervalos y Date TBC para fecha ausente/incorrecta. La representación usa UTC explícito para evitar que servidor y navegador muestren días diferentes. El mismo formato se aplica a la fecha del detalle; el listado indica Dates in UTC. La zona propia del evento y el calendario se resolverán en E02.
- Evento virtual: Online, sin usar la ciudad del centro como sede física. Se conservan las reglas actuales de modalidad; ubicación del centro como alternativa para eventos presenciales sin ubicación propia.
- Carga progresiva dentro del shell, esqueleto sin controles falsos, vacío y error recuperable. El fallo de lectura no se transforma en cero resultados y Try again conserva los filtros de URL.
- All/In person/Virtual continúan funcionando y exponen `aria-pressed`. Un `mode` inicial de URL se respeta; los parámetros repetidos no provocan una excepción. Los filtros avanzados, persistencia completa en URL, calendario y paginación se reservan a E02.

## Comprobaciones

- `npm run lint` y build de producción, incluido TypeScript: correctos.
- `scripts/test-v21-events-listing-sql.cjs`: consultas reales con PostgreSQL temporal y RLS para profesional, empresa, centro y visitante. Solo eventos publicados, sin cursos/borradores; relación del centro, orden cronológico y fechas nulas al final, límite, filtros existentes, acceso al detalle y error. Render de tarjetas sin datos, enlaces, textos largos, zona UTC en tres entornos y fecha del detalle real.
- Regresión de My Activity/Home y 120 casos de páginas del perfil: correctos. El adaptador de pruebas compartido añade `ilike`, expresiones de búsqueda parametrizadas y el orden explícito de valores nulos; no se incorpora a producción.
- Navegador: cuatro espectadores, seis eventos de muestra; modalidades, foco/Enter, tarjeta clicable, detalle/retorno, enlace al centro y logo fallido. Vacío, error/reintento y carga lenta comprobados con fallos limitados al transporte temporal.
- Anchuras 320, 390, 600, 768, 960, 961, 1.024 y 1.280 px: sin desbordamiento horizontal; dos/tres columnas y controles al detalle de 44 px. Sin errores JavaScript registrados.

Para ejecutar PostgreSQL se usa el paquete PGlite externo mediante `PGLITE_PACKAGE_PATH`; no se ha añadido dependencia ni modificado el lockfile en E01. Estas pruebas no certifican Supabase/PostgREST remoto, dispositivo físico ni notificaciones externas.

## Validación local

[Abrir Events E01](http://127.0.0.1:3157/events). Revisar cuadrícula, textos y navegación; la barra de muestra permite cambiar de rol o probar Empty list, Read error y Slow load. Cambiar a Published events restaura la lectura normal. Son seis eventos temporales, sin conexión a datos compartidos.

- [Escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e01-desktop.png).
- [Móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e01-mobile.png).
- [Error recuperable](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e01-error.png).

Vista temporal `/private/tmp/weldoo-e01-review`, aplicación 3157 y PostgreSQL 3156. Fuentes de Events idénticas; solo transporte, sesión y barra de revisión adaptados en la copia. Sin archivos `.env` privados. Scripts/resultados conservados en `../.tmp/reviews/2026-10-17-v21-e01/`, fuera de Git. `.env.local` no se modifica y `/review` no forma parte del build principal.

## Seguimiento

E02 — Filtros y calendario de Events será la siguiente propuesta tras validar E01. El contador continúa limitado a la muestra existente de 100; no se afirma haber resuelto la paginación o los filtros normalizados.

E03 revisará el detalle completo: se han registrado los antiguos asistentes/plazas derivados del 68 % de capacidad, agenda/ponente alternativos, Free sin precio y Registered usado para interés. Esta entrega comprueba la navegación y corrige únicamente su continuidad de fecha; no certifica esas acciones ni el contenido del detalle.

La preparación de publicación hasta N02 está congelada y no incluye B03/E01. N02/N05 mantienen su confirmación formal histórica; migraciones, activaciones y pruebas remotas siguen pendientes antes de publicar.

Seguimiento: [E02 — Filtros y calendario de Events](task-v21-e02-events-filters-calendar-validation.md) incorpora filtrado en servidor, paginación y calendario. La descripción anterior conserva el alcance de E01.
