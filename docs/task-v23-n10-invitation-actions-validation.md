# V23 N10 — Aceptación, rechazo y retirada de invitaciones

Implementada y verificada en local. Ignore/Accept se mantienen en el resumen; Withdraw en Sent. No se añaden Ignore/Accept al listado Received, que en V23 corresponde a Send message pendiente de N09.

Retirados Refresh y Refresh status añadidos a respuestas. Se conserva confirmación de estado y actualización del servidor; sin confirmación no cambia el contador ni desaparece la petición. Bloqueo de repetición durante la operación y de reenvío tras éxito; conflictos fuerzan lectura actual. En móvil Ignore/Accept son iconos redondos de 40px con nombres accesibles, en una fila junto a avatar y datos; la nota y los estados conservan su lectura.

SQL integrado pasa para los tres roles: cancel/reject/accept, solo participantes y dirección correcta, carreras/409, datos de People privados, elegibilidad de mensaje y conservación de historial. Las rutas validan identidad, solicitud pendiente y destinatario activo antes de aceptar. No se alteran reglas de permisos.

Navegador aislado: primer Accept falla y conserva contador 25 y acción disponible; reintento confirmado pasa a 24; Ignore pasa a 23; Withdraw reduce Sent de 25 a 24 y retira la fila. Sin botones Refresh extra. Evidencia assets/v23-n10-invitation-actions.jpg. No se aceptó/rechazó/retiró ninguna relación real.
