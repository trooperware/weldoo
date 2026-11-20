# V23 H10 — Envío de publicaciones a contactos

Completada en local. El diálogo se ajusta al flujo v23: búsqueda, casillas, Cancel y Send. Se retiran previsualización del post, chips para retirar seleccionados, botones de cargar/recargar contactos y View Messages, ausentes en la referencia. Más contactos se cargan al desplazarse. Los envíos confirmados cierran el diálogo y muestran Sent to seguido de nombres. Se preservan los resultados por destinatario si hay entregas parciales o inciertas; una respuesta incompleta se trata como no confirmada y no habilita reenvío automático.

Navegador con proxy aislado que bloquea toda escritura compartida: Send desactivado sin selección; selección de Ana, búsqueda Biel y conservación de Ana; éxito simulado cierra y confirma Sent to Review Ana. Dos seleccionados con resultado parcial muestran Sent y Delivery unconfirmed, sin otro Send. Cancel cierra. No se enviaron mensajes reales.

Prueba test-v21-post-send-contact repetida con PostgreSQL temporal PGlite instalado solo en /private/tmp/weldoo-v23-db: pasan rutas reales, tres roles, tarjeta en inbox receptor, multiselección, rechazo de ajenos/pendientes/inactivos/duplicados, ausencia de efectos antes de validar, ocultación de original y entrega incierta. También pasan de nuevo las pruebas SQL de Repost; se actualiza H08 sin quitar su dependencia remota. Lint, TypeScript y build correctos.

El máximo existente de ocho destinatarios se conserva como límite del servidor. No se añade ningún destinatario ni estado online inventado.

![Entrega parcial simulada](assets/v23-h10/isolated-partial-delivery.jpg)
