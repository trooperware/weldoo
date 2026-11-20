# V23 E17 — Modal de edición de eventos publicados y borradores

El lápiz de Created abre Edit event en un modal de 680 px con el formulario de creación precargado. Incluye contenido, fechas, agenda, ponentes y campos activados; conserva campos heredados. GET privado comprueba sesión, centro propietario, UUID y tipo de evento. Despliega los mismos permisos existentes.

Guardar actualiza el mismo ID mediante la ruta real de gestión, con expectedStatus para detectar cambios de estado concurrentes. El modal solo se cierra ante confirmación válida del ID. Fallos conservan el texto; carga recuperable, cierre/Cancel/Escape, foco inicial y retorno al lápiz, bloqueo durante guardado, scroll interno y fondo bloqueado.

Pruebas: test-v23-event-edit-modal-sql.cjs pasa con rutas reales, carga privada, rechazo de no propietarios, edición del mismo registro y conservación de agenda; regresión E15 incluida. Compilación de producción y lint de los componentes nuevos pasan. Navegador aislado: cargar evento publicado, editar título, error 503 conservando datos, reintentar, cerrar tras éxito, reabrir con título actualizado y agenda/ponente conservados. 390 px sin desbordamiento. Evidencia assets/v23-e17-edit-retry-mobile.png.

Limitaciones: permisos de creación/gestión siguen limitados a School; activaciones de campos pendientes según E13–E16. No se modificaron eventos reales. El guardado de borrador continúa sujeto a las validaciones mínimas documentadas en E13.
