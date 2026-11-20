# V23 E03 — Vista de calendario y sincronización Google, Outlook e ICS

Calendario, accesos a Google/Outlook y exportación ICS implementados en local. Activación de discovery y sincronización automática externa pendientes.

Referencia comprobada en navegador y código: Sync calendar abre tres opciones. Google/Outlook solo abren sus páginas principales; no suscriben ni importan eventos. La exportación demo carece de fechas. Se mantienen esos dos accesos, sin prometer actualización automática, y se implementa un ICS válido con eventos publicados que tienen fecha. No se conecta una cuenta externa ni se evade el acceso privado del sitio.

Calendario: mes anterior/siguiente, semana de lunes a domingo, fecha actual destacada, hasta tres eventos por día y +N more como texto. Retirados enlaces extra de día/View all, agenda móvil inventada y contadores/leyendas extra. Se conservan filtros al navegar y enlaces al detalle. Sin desbordamiento a 320px; modal 288px y tres opciones.

API /api/events/calendar lee todos los publicados con fecha mediante lotes de 200 ordenados por UUID y cursor; excluye borradores/cursos/fechas ausentes incluso para su propietario. No corta silenciosamente en la primera página. Límites defensivos de 10000 eventos y 10MiB producen error, nunca archivo parcial. Un fallo tardío también produce JSON/error, sin descargar un calendario incompleto. Las fechas UTC, UID, escape de texto y plegado UTF-8 se comparten con la exportación individual.

El cliente descarga solo una respuesta text/calendar confirmada, conserva el modal ante error, permite reintentar con la misma opción y aborta al cerrar. SQL desechable: 206 eventos únicos en dos lotes, tres roles y visitante, publicación y error en segundo lote correctos. Sigue pasando la prueba de exportación individual (inyección/UTF-8/UTC/privacidad). TypeScript/lint correctos.

Navegador aislado: noviembre con tres títulos y +3 more; enlaces Google/Outlook verificados sin abrir sesión externa. Primer ICS falla y mantiene modal; reintento descarga archivo con seis VEVENT, DTSTART y END:VCALENDAR. La comprobación de descarga tardó 2098.3233 segundos de espera medida por la herramienta; se excluyen 34 min 58 s del cómputo activo. Evidencia assets/v23-e03-events-calendar.jpg.

Pendiente: habilitar discovery y concretar una suscripción/actualización automática para Google/Outlook; el prototipo no implementa esa integración. No se presentan enlaces de apertura como sincronización real.
