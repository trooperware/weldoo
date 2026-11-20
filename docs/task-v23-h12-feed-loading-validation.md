# V23 H12 — Carga progresiva y final del feed

Completada en local. Se conserva la carga automática por lotes de cinco y se ajusta el final al texto y presentación v23: You're all caught up ✓, sin tarjeta adicional.

Navegador con proxy aislado: se fuerza error 503 al pedir la página siguiente; las cinco publicaciones cargadas siguen presentes y aparece la recuperación. Try again recupera la siguiente página; la respuesta contiene deliberadamente un duplicado y el resultado final tiene diez identificadores, todos únicos. Se muestra el final de lista y cesa la carga. No se ha cambiado contenido compartido.

Lint y compilación con TypeScript correctos. Se mantienen cancelación al desmontar, exclusión de peticiones simultáneas y preservación de ancla de desplazamiento del código existente. La paginación sigue siendo por posiciones: no se certifica consistencia bajo altas/bajas masivas concurrentes ni escalabilidad de cursor, que exceden la referencia de esta tarea.

![Carga recuperada y final de lista](assets/v23-h12/isolated-feed-recovered.jpg)
