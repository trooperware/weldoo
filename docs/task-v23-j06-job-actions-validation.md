# V23 J06 — Acciones Apply now, confirmación y Save del detalle

Implementado y comprobado en desarrollo el 24/10/2026.

Confirmación con resumen de la oferta, perfil real y texto de consentimiento de la demo. Diálogo accesible con Escape/foco y bloqueo durante el envío. Applied queda desactivado; Saved ✓ refleja el guardado. Eliminada la duplicación de Apply now para el modo both (usa la candidatura interna existente). Cada oferta/cuenta tiene su propia instancia de acciones para evitar arrastrar el estado de otra oferta. Bloqueo inmediato de doble clic y validación de respuestas antes de confirmar éxito; la entrada a sesión conserva el destino.

Navegador: abrir/cancelar el diálogo no envía candidatura; Siemens ya aplicada muestra Applied desactivado y cambiar a TIG deja Apply now activo. Captura ../../.tmp/v23-jobs-review/j06-apply-dialog.png. Pruebas SQL/API aisladas: candidatura profesional, duplicados, plazo vencido, externa, cuenta cambiada, permisos de Company/School, guardar publicada y retirar guardada. ESLint/TypeScript correctos.

No se han enviado candidaturas ni notificaciones reales de prueba ni modificado guardados de producción. El éxito de escritura se verifica con la API real sobre una base aislada; no se afirma una candidatura completa con cuentas reales en producción.
