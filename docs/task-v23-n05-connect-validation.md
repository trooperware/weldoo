# V23 N05 — Solicitudes de conexión y modal de Connect

Implementada y verificada en local. El modal adopta el ancho 420px y estructura V23: identidad del destinatario, nota opcional hasta 300 caracteres, hint, Cancel y Send request. Se eliminan título y cierre visual extra, contador de caracteres y botón Refresh status. Se conserva título accesible invisible, teclado, bloqueo de foco y cierre por fondo/Escape. El borrador permanece tras un error y no se anuncia envío sin confirmación.

Pending permite cancelar, mostrando Cancel al pasar el puntero. La acción usa el ID real devuelto; Connected sustituye Message en la tarjeta. El botón Connected del prototipo solo cambia una clase CSS sin modificar una conexión: no se inventa una desconexión persistida para imitar ese cambio cosmético.

Pruebas existentes de rutas: notas inválidas, JSON, UUID, 401/403/404, propietario/origen, miembros activos, conflicto, carrera, accept/reject/cancel y notificaciones correctos. El cliente maneja offline/JSON inválido/sin ID de confirmación. TypeScript/lint pasan. Navegador con backend local simulado: error conserva Controlled failure; reintento confirma Pending y cancelación vuelve a Connect. Sin invitaciones, mensajes ni notificaciones reales. Evidencia assets/v23-n05-connect-failure.jpg.
