# V21 E02 — Filtros y calendario de Events

Estado: **validada por el usuario el 17 de octubre de 2026**. E03 — Detalle, guardados e interés autorizada a continuación en local.

No se ha hecho deploy, commit, push, migración remota ni modificación de datos compartidos. La migración 0022 se aplica únicamente a PostgreSQL temporal; `.env.local` permanece intacto.

## Referencia y comportamiento

Se usan `buildEvents`, `applyEvFilters`, `setEvView` y `buildEvCalendar` del HTML v21. El changelog remite a las vistas de Events; no especifica campos de almacenamiento ni valida los datos demo. La referencia del prototipo sigue siendo su código: el navegador bloquea `file://` y no se ha eludido esa restricción.

- Type: All types, In person y Virtual. La modalidad conserva el criterio existente: URL online no vacía o ubicación Online. Se evalúa en servidor antes de paginar.
- Date: From/To inclusivos como días UTC; se incluyen eventos cuyo intervalo se solapa con el rango. Un final a medianoche es exclusivo: no ocupa el día siguiente. Un evento instantáneo ocupa su día. Los eventos sin inicio se conservan en la cuadrícula sin filtro de fechas y se excluyen de un rango/calendario.
- Country, City y Language usan campos opcionales explícitos. No se extraen del texto de ubicación ni del domicilio del centro. Datos antiguos permanecen sin clasificar; no se rellenan automáticamente.
- Países y lenguas se sugieren únicamente a partir de eventos publicados. City ofrece hasta 200 sugerencias publicadas del país seleccionado y permite introducir otra ciudad guardada; el filtro es igualdad sin distinguir mayúsculas. El límite de sugerencias no limita los resultados.
- Se conservan búsqueda textual, ubicación y topic de los enlaces anteriores. La búsqueda trata comillas, comas, paréntesis, `%`, `_` y barras como texto literal. Los valores se pasan a PostgreSQL como parámetros.
- Apply filters aplica los campos juntos y reinicia página. Clear filters conserva vista/mes. Los controles activos están marcados; Date permite Escape y cierre al pulsar fuera. Formularios GET y enlaces conservan selección en URL, recarga y retroceso sin estado paralelo de filtros.

La cuadrícula pagina **12 eventos** con total exacto y orden estable por inicio, publicación e ID. Se elimina el límite visible de 100 en E02. Las páginas inexistentes muestran recuperación a la primera. El máximo de página es 10.000; si se alcanza, se pide acotar mediante filtros. La paginación por desplazamiento sigue siendo una decisión MVP, no una prueba de carga a escala.

El calendario consulta el mismo conjunto publicado y filtrado. Muestra un mes/año real en UTC; no reconstruye el año a partir de textos demo. Cuenta todos los eventos del mes y de cada día, incluidos intervalos que cruzan meses/años. Cada día muestra hasta tres enlaces y permite abrir la cuadrícula de ese día con su total y paginación, evitando ocultar resultados de días con muchos eventos. Las fechas sin inicio se contabilizan aparte. En escritorio hay siete columnas de lunes a domingo; hasta 600 px se usa una agenda mensual legible. No se implementa sincronización externa o exportación de calendario en E02.

Grid/Calendar conserva mes y página. Al cambiar filtros o abrir un día se empieza en página 1. Las tarjetas/enlaces del calendario incluyen un retorno validado: Back to Events recupera filtros, vista, mes y página. Solo admite `/events`; no acepta destinos externos, rutas ajenas ni selecciones inválidas.

## Datos, permisos y compatibilidad

`src/db/migrations/0022_events_discovery.sql` añade `event_country`, `event_city` y `event_language`, con catálogos/longitudes comprobados en servidor y base de datos. El formulario de gestión existente del centro permite guardarlos, editarlos y vaciarlos. Omitir campos conserva los valores anteriores; enviar vacío los borra explícitamente. No se amplían roles de creación, propiedad, inscripción o asistencia.

La función `events_discovery_page` es **SECURITY INVOKER**, con RLS vigente, acceso revocado a PUBLIC y ejecución para anon/authenticated. Todas sus ramas (tarjetas, recuentos, días y sugerencias) exigen `published` y `sector_event`, incluso para el propietario. El resultado contiene solo las columnas públicas necesarias, sin autor interno, agenda privada o registro. Las tarjetas son 12; el calendario agrega hasta 31 días con tres enlaces por día. Índices parciales cubren orden, país, ciudad, idioma y búsqueda de texto.

La configuración privada `WELDOO_EVENTS_DISCOVERY_V21_ENABLED` permanece **false** por defecto. Sin 0022 se conserva la superficie E01 y las consultas/formulario anteriores. Un enlace que pida funciones nuevas con la configuración desactivada muestra indisponibilidad; no devuelve silenciosamente resultados sin filtrar. Con E02 activada, un fallo de RPC/migración muestra error y reintento que conserva URL, nunca un falso cero.

## Verificación

- `scripts/test-v21-events-discovery-sql.cjs`, con PostgreSQL temporal y RLS reales: cuatro espectadores, 1.205 coincidencias, combinación de filtros antes de paginar, páginas estables 12/12/5, resultado virtual posterior a los primeros 100 y calendario completo de 1.205 eventos con solo tres enlaces de muestra.
- Borradores, cursos y sus países/idiomas/ciudades privados no entran en descubrimiento ni sugerencias. Endpoint real: visitante/profesional/empresa denegados; centro propietario guarda, conserva campos omitidos y vacía valores; entidad ajena devuelve 404. Actualización directa ajena bloqueada por RLS y códigos inválidos rechazados en base de datos.
- Rango recortado por mes, fin exclusivo a medianoche, instante, cambio de año, 29 de febrero, falta de fecha, búsqueda literal, parámetros repetidos/malformados, página inexistente, retorno seguro, configuración desactivada y error recuperable. Preflight: todas las comprobaciones correctas.
- Regresión E01 sobre base sin 0022 y 120 casos de páginas del perfil: correctos. Lint, tipos y build de producción correctos; sin rutas `/review` en el build principal.
- Navegador local: combinación real Type/Country/City/Language/Date, recarga, teclado/Escape, detalle y retorno al calendario filtrado, día con 18 eventos, segunda página, cambio de vista y retroceso. Cuatro espectadores; edición/guardado del centro y filtrado del evento después de recargar. Datos de muestra restaurados al terminar.
- Se corrigió una diferencia real de hidratación en el formulario del centro: distintas versiones ICU producían nombres de país diferentes (FK). Países e idiomas usan ahora etiquetas fijas compartidas entre servidor y navegador. La prueba final usa el formulario completo, no oculta avisos.
- Móvil/escritorio 320, 390, 600, 768, 960, 961 y 1.280 px: sin desbordamiento; selector de fechas móvil dentro de pantalla, calendario/agenda y controles de 44 px. Vacío, error/reintento y carga lenta comprobados contra el transporte de prueba.

Las pruebas temporales no certifican Supabase/PostgREST remoto, navegador de teléfono físico o rendimiento bajo carga. El catálogo de idiomas de esta entrega contiene las opciones declaradas en `EVENT_LANGUAGES`; ampliarlo exige conservar la correspondencia con la restricción de base de datos.

## Validación local y activación posterior

[Abrir E02 — Events](http://127.0.0.1:3159/events?view=calendar&month=2026-11). La barra superior cambia espectador y estado de muestra; Published events restaura lecturas normales y Reset sample restaura solo PostgreSQL temporal.

- [Calendario de escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e02-calendar-desktop.png).
- [Agenda móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e02-calendar-mobile.png).
- [Selector de fechas móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e02-date-mobile.png).
- [Resultado de campos guardados](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-e02-persisted-filter.png).

Copia `/private/tmp/weldoo-e02-review`, aplicación 3159 y base temporal 3158. Solo transporte/sesión/barra de muestra se adaptan. No se copian archivos de entorno privados. Scripts, registros, resultados y huellas se guardan en `../.tmp/reviews/2026-10-17-v21-e02/`, fuera de Git.

Antes de una futura activación autorizada: aplicar 0022 en el entorno de destino, ejecutar `src/db/checks/0022_events_discovery_preflight.sql`, comprobar RLS/RPC, guardados y filtros con Supabase/PostgREST real y solo después habilitar la configuración. El paquete congelado hasta N02 no incluye E02/0022; deberá regenerarse. N02/N05 conservan sus estados históricos de confirmación formal.

Siguiente propuesta tras validar E02: **E03 — Detalle, guardados e interés**. Se mantienen sus hallazgos pendientes sobre asistentes/plazas calculados, agenda/ponente alternativos, precio vacío y Registered usado para interés. E04 revisará integralmente gestión/permisos, incluido estado/onboarding de la cuenta; no se certifica aquí el contenido ni las acciones del detalle.
