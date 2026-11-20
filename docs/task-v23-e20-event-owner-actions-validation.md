# V23 E20 — Acciones de ocultar, mostrar, eliminar y retirar guardados de Events

Implementado Hide/Show conservando estado previo (draft/published), fecha de publicación y datos. Migración 0046 usa el estado no público archived existente y guarda hidden_previous_status; RPC transaccional y con bloqueo de fila impide cambios por no propietarios. Edición de un evento oculto conserva su ocultación. UI mantiene etiqueta Draft/Published y añade (hidden).

Eliminación mediante ruta propia con comprobaciones de sesión, propietario y tipo; confirmación explícita Delete event. Las relaciones ya definen cascada para guardados/intereses y SET NULL para referencia compartida. Retirar guardado conserva el flujo existente y su confirmación. No se han eliminado eventos reales.

Pruebas: test-v23-event-owner-actions-sql.cjs pasa con rutas reales y PostgreSQL/RLS: ocultar/mostrar publicado y borrador, repetición idempotente, publicación conservada, edición oculta, rechazo por rol/propiedad, eliminar mismo ID y repetición 404, flag apagado. Compilación/lint correctos. Navegador aislado: Hide→hidden/Show, Show→original, diálogo Delete y Cancel conservando la fila. 320 px sin desbordamiento. Evidencia assets/v23-e20-delete-confirmation.png. Borrado efectivo comprobado en datos desechables mediante la ruta real.

Pendiente: aplicar 0046 y activar WELDOO_EVENT_VISIBILITY_V23_ENABLED; no se ha cambiado destino. Company continúa pendiente del modelo de organizadores.
