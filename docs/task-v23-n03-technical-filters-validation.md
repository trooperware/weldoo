# V23 N03 — Filtros avanzados de roles y competencias

Implementados y verificados en local; los grupos estructurados siguen pendientes de activación de P05. Se mantienen seis grupos técnicos con etiquetas V23 y valores persistidos canónicos; Type of business se incorpora en N04.

Retirados campos de texto Other, botones Add, Cancel, explicación técnica extra y filtros Location/Availability/Experience. Solo Close, Clear all filters y Apply (N active), con contadores de grupo. Se retiran las etiquetas extra de filtros fuera del modal. La selección actualiza resultados detrás del modal conservando este abierto, sin crear una entrada de historial por casilla. Cerrar con X/Escape conserva los filtros como el prototipo. Clear all filters limpia grupos conservando búsqueda/tipo.

Corrección funcional detectada en personMatchesAdvFilters: V23 acepta skill OR certification en los grupos técnicos. El lector ahora incluye los perfiles con solo certificación sin alterar sus declaraciones ni presentar una cualificación nueva. Sigue OR dentro de grupo y AND entre grupos. Se actualiza la prueba histórica a este contrato V23. Se mantienen límites, filtros antiguos en URL y rechazo de filtros no activados; no se convierten errores en resultados amplios.

Pruebas: los seis grupos, rol vs posición, certificación sola, valores con comas/escapes, URL sin pérdidas, input inválido, rollout apagado y 1205 coincidencias paginadas pasan. TypeScript/lint correctos. Navegador aislado: Welder+TIG mantiene modal abierto, Apply (2 active), Close conserva URL/contador; reabrir, Clear all filters y Escape vuelven a cero y devuelven foco. No se cambió la configuración ni datos compartidos.

## Dependencia adicional encontrada en N04

La referencia también filtra competencias de Company/School, que no tienen modelo persistido equivalente. La consulta actual de competencias sigue cubriendo Professional. La paridad global All queda pendiente de esos campos y no se considera completada por la prueba profesional.
