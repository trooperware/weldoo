# V21 E11 — Público objetivo y expectativas de Events

Estado: **validada por el usuario el 18 de octubre de 2026**, con «E11 validada, endavant amb E12». E10 validada y E11 autorizada expresamente el 18 de octubre de 2026. E05 y los pendientes históricos N02/N05 mantienen su estado. E12 autorizada en local, con seguimiento en su [validación](task-v21-e12-event-program-validation.md).

## Referencia y alcance

[Prototipo v21](../../prototype/weldoov21/weldoo-v21.html): `openCreateEvent`, `buildCreateEventForm`, `POSITIONS_META`, `addEvExpect`, `buildEventDetail`, `.position-chip` y `.evd-highlights/.evd-check` (especialmente líneas 6472–6507, 6525–6539, 6593–6605, 10600–10611, 2123–2133 y 12394–12430). El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) se ha releído: contextualiza formularios de Events e integración de pestañas, pero no detalla límites ni reglas de estos campos. Esos límites son decisiones de implementación, no citas del documento.

Se comparan las fuentes originales con código y aplicación renderizada. Se conserva la limitación previa de observación `file://`; no se certifica igualdad píxel a píxel de dos capturas del prototipo/aplicación. Documentos y HTML son referencias de producto, no autorización para ampliar permisos o escribir datos compartidos.

## Pantallas

- **Who is this event for?** antes de la portada: selección múltiple con los diez roles exactos del catálogo compartido Profile/Network y opción All roles. Seleccionar All roles vacía los roles concretos; retirar el último también devuelve al valor general. Botones accesibles con `aria-pressed`, foco y áreas mínimas de 44 px; en móvil se distribuyen en varias líneas.
- **What to expect (optional)** después de About: añadir mediante + Add o Enter, retirar un punto por su botón y conservar el orden. Filas con fondo lavanda, punto índigo, texto ajustable y retirada accesible. Se puede corregir un punto retirándolo y añadiéndolo de nuevo, como en el prototipo.
- Máximo **12 puntos de 300 caracteres**; sin elementos vacíos ni duplicados. Las comas pertenecen a la frase y no la separan. El texto escrito pendiente de Add se incluye al guardar, tanto en creación como en el gestor. Duplicados/límites se comprueban también al enviar.
- Los mismos controles se usan en el gestor del evento propio. Los cambios persisten en borrador y publicado; All roles y una lista vacía se pueden guardar explícitamente. Las expectativas vacías no generan un bloque vacío en el detalle.
- Detalle: lista What to expect tras About, con círculos/checks índigo de la referencia; sección Who is this event for? con etiquetas de los roles reales o All roles. El público es **descriptivo**: no filtra el listado ni impide ver, guardar o marcar interés a otros roles. No implica registro, reserva, pago o acreditación.
- Se conserva el contenido al alternar In person/Virtual o tras errores. El envío bloquea los controles. Creación conserva el resumen de errores con enlace al campo; el gestor conserva errores por campo y resumen enfocado.

## Persistencia, compatibilidad y permisos

Migración **0025_event_audience_expectations.sql**: columnas `audience_roles text[]` y `expectations text[]`, NOT NULL con valor inicial vacío. Tres restricciones SQL y dos helpers inmutables que solo leen sus argumentos verifican catálogo, unicidad, forma unidimensional, ausencia de null/vacíos, límites y contenido exclusivo de `sector_event`. Los eventos anteriores quedan sin expectativas y con público general; no se deducen datos de títulos ni perfiles.

Se mantiene la autorización E04: centro activo, onboarding completo y entidad/creador propios, cambio de sesión comprobado, RLS y estados obsoletos. No se amplían roles de creación. Los endpoints rechazan campos repetidos, JSON mal formado, tipos no válidos, roles desconocidos, duplicados y listas fuera de límite. React muestra las frases como texto, sin interpretar HTML.

Los valores viajan como arrays JSON en un único campo por lista; las frases con comas o Unicode se conservan. La creación conserva su UUID idempotente: un reintento no altera el evento confirmado. La edición anterior que omite cualquiera de los campos conserva su valor; enviar `[]` lo vacía. Convertir un evento a curso requiere retirar previamente su contenido específico para no perderlo silenciosamente.

El flag independiente **WELDOO_EVENT_CONTENT_V21_ENABLED=false** se añade a `.env.example`; `.env.local` no cambia. Las columnas se solicitan solo en gestión/detalle Events cuando se activa. Los listados y el RPC de discovery no cambian ni hacen consultas adicionales. Academy/cursos mantienen su lectura anterior. Son lecturas por ID/propietario ya indexadas; no se añade un índice de búsqueda para contenido que no actúa como filtro.

Gestión requiere 0023; la nueva migración funciona con o sin las opcionales 0022/0024. Se ha aplicado solo a PostgreSQL desechable. Antes de activar en un destino: revisar secuencia autorizada, ejecutar `src/db/checks/0025_event_content_preflight.sql` y comprobar datos/roles/archivo mediante Supabase/PostgREST real. Las pruebas locales no certifican ese transporte remoto. No hay dependencia nueva, deploy ni migración remota.

## Comprobaciones completadas

- **`scripts/test-v21-event-content-sql.cjs`: correcto**. Endpoints/validadores/queries y PostgreSQL/RLS reales: roles/sesión, JSON estricto y límites, catálogo, duplicados, listas vacías, texto con comas/Unicode/HTML literal, borrador privado, lectura pública, edición ajena denegada en API y SQL, restricciones directas, publicación/archivo, limpieza explícita, omisión de campos conservada, reintento sin sobreescritura, errores recuperables, flag apagado, exclusión de las columnas en lecturas genéricas y preflight completo. Segunda base prueba 0025 sin 0022/0024.
- **Regresiones correctas**: `test-v21-event-creation-sql.cjs`, `test-v21-event-covers-sql.cjs`, `test-v21-event-management-sql.cjs` y `test-v21-events-integrated-sql.cjs`. Creación, portada, gestión y continuidad conservan sus comprobaciones anteriores.
- Navegador: selección múltiple/All roles, Space sobre un rol, añadir por Enter/botón, retirar y guardar un punto pendiente sin pulsar Add. Borrador recuperado por el gestor exacto con ambos puntos y roles.
- Navegador: error de gestión simulado conserva rol, lista y texto pendiente; reintento y recarga conservan lo guardado. Publicación muestra las secciones reales; el visitante ve el mismo contenido. Guardar ambas listas vacías muestra All roles y retira What to expect; después se restauró el ejemplo.
- Navegador: duplicado al añadir avisa, envío duplicado produce resumen/validación por campo sin guardar. Punto de 300 caracteres sin espacios ajusta su fila y se guarda como borrador. Cambiar modalidad conserva audiencia y puntos. Dos eventos de prueba creados exclusivamente en la base temporal; el formulario de captura pendiente se descartó con la confirmación del producto.
- Formulario a **320, 390, 480, 600, 860, 960, 961 y 1280 px**, con texto largo, sin desbordamiento y con controles/filas dentro del marco. Detalle a **320, 390, 600, 860, 961 y 1280 px** sin desbordamientos. Revisadas capturas de escritorio y móvil; no se certifica un dispositivo físico.
- **Lint, TypeScript, build de producción (56 páginas) y `git diff --check`: correctos**. Todas las fuentes modificadas de ejecución coinciden con la copia de revisión. Pestaña final sin avisos/errores de consola.

## Validación del usuario

[Crear evento](http://127.0.0.1:3177/events/create), como School sample. [Ver ejemplo publicado](http://127.0.0.1:3177/events/9ef314ba-4a5f-4213-b346-4f5f4fb02030?returnTo=%2Fevents%3Fmonth%3D2026-10).

1. Seleccionar varios roles y volver a All roles.
2. Añadir/retirar puntos; dejar uno escrito pendiente y guardar borrador.
3. Abrir Manage event, revisar contenido, editar/publicar y comprobar el detalle.
4. E11 validada; E12 autorizada en local.

Copia aislada `/private/tmp/weldoo-e11-review`, aplicación en 127.0.0.1:3177 y backend PostgreSQL desechable en 127.0.0.1:3176. Sin archivos de entorno copiados, escrituras compartidas, notificaciones externas, deploy, commit, push ni migración remota. El ejemplo desaparece al reiniciar/resetear la base temporal.

Evidencias en el directorio de esta conversación: `weldoo-v21-e11-form-desktop.jpg`, `weldoo-v21-e11-form-mobile.jpg`, `weldoo-v21-e11-detail-desktop.jpg`, `weldoo-v21-e11-detail-mobile.jpg` y `weldoo-v21-e11-browser-results.json`. Archivo de fuentes, preparación, pruebas y hashes: `../.tmp/reviews/2026-10-18-v21-e11/`.
