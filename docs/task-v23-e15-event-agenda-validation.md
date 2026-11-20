# V23 E15 — Agenda con horas de inicio, fin y descripción

Implementado: añadir/quitar días, título con foco automático, inicio y fin (09:00–17:00 iniciales), descripción opcional, edición y detalle público. Conserva agendas antiguas y campos omitidos. Validación de horas y longitudes en servidor y PostgreSQL.

Verificación: test-v23-event-agenda-details-sql.cjs y regresión test-v21-event-program-sql.cjs pasan; compilación de producción correcta. Navegador aislado: añadir dos días, editar horarios/descripción, eliminar el primero y conservar/renumerar el segundo. A 320 px no hay desbordamiento; campos de horas de 93,5 px y descripción de 219 px.

Evidencia: assets/v23-e15-agenda-mobile.png.

Pendiente de activación: migración 0044 y WELDOO_EVENT_AGENDA_V23_ENABLED, además del programa 0026. No se han aplicado cambios remotos. Se mantienen las dependencias de roles y borradores de E13.
