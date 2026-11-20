# V23 AC04 — Reacciones en la sección Reactions

Implementada en local; activación de símbolos pendiente.

Referencia exhaustiva: aparecen exactamente 👍, 👏, 💡 y 🔥 en actividad pública. El esquema Likes solo conservaba presencia de la reacción. Migración aditiva 0042 añade reaction_emoji con esos cuatro valores y default 👍 para Likes históricos. Lectura protegida por WELDOO_ACTIVITY_REACTIONS_V23_ENABLED; apagada no selecciona la nueva columna. RLS, unicidad y API Like existentes se conservan. No se añade selector ni endpoint nuevo para elegir una reacción.

Activity identifica al actor y al autor original. Like propio mantiene likes this; público muestra reacted y el símbolo guardado. Reacciones distintas de Like conservan su símbolo también en vista propia. Retirar una reacción elimina su acción de Reactions; la publicación y otras cuentas no cambian. Sin cajas de comentario ni controles extra.

Tres pruebas de presentación/etiquetas/vacío y SQL real por tres roles pasan: cuatro símbolos, default histórico, compatibilidad con rollout apagado, permisos, DELETE Like real y POST que restaura 👍, catálogo y RLS. TypeScript, lint, diff y build correctos.

Navegador aislado: cuatro símbolos públicos, cero cajas de comentario; retirada propia por teclado cambia cuatro entradas a tres, conservando las otras. No se interactúa con publicaciones reales. [Captura](assets/v23-ac04-isolated-public-reactions.jpg).

Pendiente verificar/aplicar 0042 y activar WELDOO_ACTIVITY_REACTIONS_V23_ENABLED en destino. Ninguna migración compartida aplicada.
