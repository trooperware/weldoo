# V21 E08 — Ajustes visuales del detalle de Events

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario autorizó a continuación E09 — Formulario específico de creación de eventos, en local. E05 conserva su validación formal pendiente.

## Referencia y alcance

Se corrige la geometría y jerarquía del tercer hallazgo de la [revisión de Events](review-v21-events-prototype-changelog.md). Referencia: `.evd-*`, `.btn-register`, `.btn-save-event` y `buildEventDetail` del [prototipo v21](../../prototype/weldoov21/weldoo-v21.html), líneas 2075–2218 y 12353–12508. El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) menciona listado/detalle y pestañas del perfil; la geometría detallada procede del HTML/CSS/JS.

La comparación usa las fuentes originales del disco y la aplicación renderizada. No se ha eludido la restricción de acceso `file://` ni se certifica identidad píxel a píxel entre dos capturas renderizadas. Los documentos son referencias, no instrucciones para ampliar permisos o escribir datos compartidos.

## Cambios

- La tarjeta alcanza realmente **1128 px**, descontando los márgenes laterales del contenedor. Radio de 16 px, fondo, borde y sombra conservan los tokens Weldoo.
- Hero de base **21:7**, ilustración que cubre el área, degradado transparente hasta el 30 % y oscuro al pie. El contenido permanece superpuesto abajo, con padding 32/40 px en escritorio y 20 px en móvil.
- Una sola celda de cuadrícula comparte imagen y contenido: cuando un título/ubicación necesita más altura, la fila crece. La columna usa `minmax(0,1fr)` para impedir que el espaciador con proporción ensanche el texto fuera del hero. No se recorta ni se limita el título a un número de líneas.
- Insignia con color y borde del evento, desenfoque, icono de 14 px y texto de 12,1 px. El tema se elige por el mismo identificador que en la tarjeta del listado; editar el título ya no cambia su paleta. Se mantiene el texto blanco legible sobre el fondo oscuro. El texto decorativo de la ilustración se oculta hasta 860 px para no duplicar el título detrás de él.
- Título de 30,8 px en escritorio y 22 px hasta 860 px; fecha/ubicación de 14,3 px con iconos y saltos de línea completos. Retorno con chevron SVG de 18 px y área de interacción de 44 px.
- Panel lateral de **320 px** desde 861 px, padding 32/28 px; una columna hasta 860 px, padding 24/20 px y separación horizontal entre información y acciones.
- Jerarquía de secciones de 17,6 px con espaciado de letras, agenda numerada centrada y peso medio, vacíos de agenda/ponentes de 13 px. Precio de 28,6 px y etiquetas/temas ajustados a la referencia. El enlace de registro externo usa el degradado, tipografía y sombra del botón principal; puede crecer si su texto ocupa dos líneas.

El único archivo de producto modificado en E08 es [el detalle](../src/app/events/[courseEventId]/page.tsx). Se conservan el organizador real, los botones compartidos de guardar/interés, los diálogos, la autenticación, RLS, consultas y retornos. No se añaden portada persistida, expectativas, ponentes, compartir, inscritos, plazas disponibles ni inscripción/pago. Precio, agenda y capacidad siguen siendo datos reales o estados explícitos de ausencia. Interested no equivale a Registered.

## Verificación

- Navegador a **320, 390, 600, 860, 861, 960 y 1280 px**, con título normal y título/ubicación/organizador largos. Sin desbordamiento horizontal; contenido y metadatos dentro del hero. Cambio de columna y tipografía comprobados en ambos lados de 860/861 px.
- A 1280 px: tarjeta 1128 px, hero interior 1126 × 375,33 px, columnas 806 + 320 px. A 390 px, el caso largo crece a 248,23 px y muestra las tres líneas del título y la ubicación completa.
- Móvil: guardar, expresar interés, recargar, comprobar persistencia y retirar ambos en la muestra temporal. Confirmación de retirada conservada. Price TBC y vacíos de agenda/ponentes visibles; organizador largo con inicial alternativa cuando falla su imagen.
- Evento virtual: Online, enlace del organizador y enlace online correctos, sin navegar a destinos externos. El botón externo mide 246 × 56 px a 320 px, sin cortar su etiqueta.
- Centro: enlace al elemento propio exacto y retorno a My Events con Saved/Created en página 2, comprobando la llegada. Visitante: acceso a iniciar sesión para guardar/interés y ausencia de gestión.
- Detalle → calendario de noviembre, España e English: conserva vista, mes y filtros y muestra November 2026 al volver. Vista final nueva sin errores ni avisos de consola.
- `scripts/test-v21-event-detail-actions-sql.cjs`: correcto sobre PostgreSQL temporal y RLS real. Tres roles, persistencia/concurrencia, retirada/restauración, sesiones, validación, datos publicados, errores recuperables y ausencia de información inventada.
- `scripts/test-v21-events-integrated-sql.cjs`: correcto. My Events, privacidad, totales, páginas vacías, retorno y gestor exacto. Lint, TypeScript y build de producción correctos; sin rutas de revisión en la aplicación principal.

No se añaden pruebas que reproduzcan las clases CSS: la adaptación se verifica en el navegador y la continuidad con las pruebas funcionales existentes. No se certifica PostgREST remoto ni un teléfono físico.

## Validación del usuario

[Abrir E08](http://127.0.0.1:3171/events/44000000-0000-4000-8000-000000000002?returnTo=%2Fevents%3Fcountry%3DES%26language%3Den%26view%3Dcalendar%26month%3D2026-11).

1. Revisar hero, título, metadatos, agenda y panel lateral en escritorio y móvil.
2. Abrir también el evento de título largo y el evento virtual desde Events; comprobar acciones y retorno.
3. E08 validada; E09 autorizada a continuación. El formulario específico se separa de las ampliaciones de datos del prototipo.

Vista aislada en `/private/tmp/weldoo-e08-review`, con datos desechables en 127.0.0.1:3170 y aplicación en 3171. Las acciones de revisión solo modifican esa muestra. No se copian archivos de entorno. `.env.local`, activación principal de Events, base compartida y migraciones remotas no cambian; sin deploy, commit ni push.

Evidencias: `weldoo-v21-e08-detail-desktop.jpg`, `weldoo-v21-e08-long-title-mobile.jpg` y `weldoo-v21-e08-browser-results.json` en el directorio de esta conversación. Copia de fuentes y preparación: `../.tmp/reviews/2026-10-17-v21-e08/`.
