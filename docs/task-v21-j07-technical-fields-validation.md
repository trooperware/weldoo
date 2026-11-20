> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J07 — Campos y filtros técnicos de Jobs

Implementada en local; aceptación del usuario pendiente. Referencias: catálogo de roles/bloques del HTML v21 y changelog, que describe el detalle técnico y su continuidad con el perfil. No se siguen sus simulaciones como instrucciones.

Campos explícitos de empresa: roles profesionales, tipo de soldador, posiciones con contexto e inspección. Reutilizan el catálogo de Profile; roles cerrados, otros campos admiten valores propios acotados. Competencias y certificaciones requeridas permanecen separadas. No se atribuyen ni verifican cualificaciones. Edición conserva campos omitidos por clientes anteriores y permite vaciarlos explícitamente.

Role en filtros principales; Advanced filter con los cinco grupos del prototipo, borrador, cancelar, limpiar y aplicar, contador y etiquetas retirables. OR dentro de una categoría y AND entre categorías. Las nuevas categorías comparan valores exactos, preservando comas; procesos/materiales conservan su coincidencia anterior sin distinguir mayúsculas. El texto técnico nuevo se incluye en búsqueda SQL indexada. Se mantiene cualquier Area heredada activa, sin añadir ese control a la composición nueva.

0032 añade arrays vacíos, restricciones, índices parciales GIN y un RPC SECURITY INVOKER separado. No reinterpreta datos anteriores ni cambia RLS. Flag independiente WELDOO_JOBS_TECHNICAL_V21_ENABLED=false en .env.example; .env.local intacto. Requiere 0009/0029 y preflight/validación PostgREST autorizada antes de activar fuera de la copia local. Lecturas desactivadas omiten columnas; escrituras con esos campos se rechazan si están desactivadas. Los errores de persistencia no exponen mensajes SQL.

Test-v21-jobs-technical-sql.cjs correcto: APIs reales y SQL, flag desactivado, guardar/recuperar, omisión/vaciado, catálogo/propios/límites, publicar, visitantes/roles, filtros combinados, búsqueda técnica, proyección pública, URL con coma y preflight. Regresión J02/J04/J05/J06/Profile tabs, lint y build correctos. Navegador: tres categorías seleccionadas reducen a una oferta; Role+inspección también; gestor añade RT, guarda y recupera tras recargar, detalle muestra UT/RT sin añadir certificados. Diálogo358px en390, cancelar y detalle sin desbordamiento. Capturas J07.

Base RAM continua reiniciada con muestra reproducible (candidatura vuelve a Submitted); solo muestras locales. 0031/0032 aplicadas ahí y en tests desechables. Continúa J08 — Período salarial y filtro de Salary; no se presume anualidad de los salarios antiguos.
