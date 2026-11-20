# E16 — Exportación de Events al calendario

Implementada en local, pendiente de revisión del usuario. Descarga individual de calendario desde el detalle de un evento publicado con fecha. Archivo `.ics` con UID estable, DTSTAMP, fechas UTC, título, descripción, ubicación y enlace público. Sin fecha no se muestra la acción y la API responde 422; borrador, archivo, ID inválido o curso responden 404. Errores de lectura 503, respuestas privadas sin caché. No inscripción ni sincronización automática.

Texto escapado contra inyección de propiedades, CRLF y plegado a 75 octetos sin partir Unicode, contrastados con [RFC 5545](https://www.rfc-editor.org/info/rfc5545/). No se inventa una hora de fin: DTEND solo si existe y es posterior al inicio. La demo `downloadICS` carecía de fechas; esta implementación exporta los timestamps persistidos. Exportación por lote/suscripción queda separada.

Prueba `scripts/test-v21-event-calendar-sql.cjs` correcta con endpoints y PostgreSQL/RLS: visibilidad, UTF-8, saltos/escape, fechas UTC, ID/URL y errores. Compilación correcta. Descarga real desde el navegador e inspección del archivo: evento exacto, fechas y contenido correctos. La herramienta de descarga tardó 1307,8 segundos; ese tiempo se incluye en el registro y se distingue del trabajo restante. No se abre ni importa en servicios externos, no hay deploy ni migración.
