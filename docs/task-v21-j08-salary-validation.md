> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J08 — Período salarial y filtro de Salary

Implementada en local; aceptación pendiente. El gestor permite período explícito por hora/mes/año o no especificado. Los importes anteriores no reciben una anualidad inferida. El detalle/tarjetas muestran el período conocido; cuando el campo activado es null, indican Period not specified. Se mantiene el modelo de importes enteros.

Filtro Salary (EUR/year) con las cinco bandas del prototipo; solo salarios visibles con año y EUR explícitos. Coincidencia por solapamiento de rangos, bordes inferiores inclusivos y superiores exclusivos, última banda €70k+. Se explica en el menú. No se convierten monedas ni mensualidades. Importes desconocidos, ocultos, sin período o de otra moneda quedan fuera. URL, chips, retiro y retorno conservan el filtro.

0033 añade período nullable, restricción e índice parcial y RPC separado SECURITY INVOKER, tras0032. Sin cambios de RLS ni permisos históricos. El nuevo RPC devuelve importes ocultos como null; salary_visible sigue siendo un control de presentación en la tabla histórica, no una garantía nueva de confidencialidad de acceso directo. Antes de producción revisar si debe ser confidencial y definir una proyección pública/privilegios específica. Flag salarial false y dependiente del técnico; .env.local intacto. Clientes antiguos conservan período omitido; vacío explícito lo retira.

Tests reales API/SQL de período/omisión/vaciado/flags, rangos/zero/INT_MAX, bordes, anual-EUR, ocultos, moneda/mes/hora/sin clasificar, restricciones, preflight, URL y presentación correctos. Regresiones J04/J06/J07 y detalle, lint/build correctos. Navegador: filtro25–35 muestra oferta30–40 anual; cambiar a mensual guarda/recupera y excluye la oferta; restaurar año la recupera; móvil390 sin desbordamiento. Capturas J08. Migración aplicada solo en PostgreSQL desechable y base RAM aislada3184. Sin despliegue.

Continúa J09 — Revisión integrada de Jobs y pendientes; después Academy/Courses.
