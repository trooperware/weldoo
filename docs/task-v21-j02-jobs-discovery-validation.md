> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J02 — Filtros, búsqueda y paginación de Jobs

Implementada y revisada en local, pendiente de aceptación del usuario. Búsqueda y filtros se aplican antes de paginar; 20 filas, total real y orden publicado/creado/ID estable. Se elimina la manipulación del DOM que ocultaba tarjetas y cambiaba el contador de la página cargada. El buscador conserva filtros, reinicia página/selección y limita 120 caracteres. Navegar por filtros reinicia a página 1; una página vacía permite volver al inicio.

Procesos y materiales separados de Area, multiselección OR dentro y AND entre grupos, valores explícitos del catálogo compartido más los valores antiguos guardados. No se infieren equivalencias o certificados. Las ubicaciones proceden del conjunto publicado, no solo de la página actual (selector limitado a 200 valores). Dropdowns desplazables, 44 px, cierre al elegir, fuera o Escape mediante el control compartido. Requisitos por rol/posición/inspección y salario anual requieren sus unidades/modelo; J02 no los da por implementados.

Migración 0029 requiere la histórica 0009; no cambia filas, permisos o RLS. RPC SECURITY INVOKER, proyección explícita de campos públicos, límites de entradas/listas/página, índices de búsqueda/orden y nombres de empresa. Flag `WELDOO_JOBS_DISCOVERY_V21_ENABLED=false` por defecto; `.env.local` sin cambios. Preflight y Supabase/PostgREST real necesarios antes de activarlo en destino. Solo base temporal migrada.

Prueba `test-v21-jobs-discovery-sql.cjs` correcta con 126 ofertas, páginas disjuntas, coincidencia posterior a 100, filtros/roles, comodines literales, RLS y límites. Lint/build correctos. Navegador: 46 ofertas, página 2, material Steel vuelve a página 1, búsqueda 45 devuelve la oferta de página posterior y conserva filtro. Dropdown 288 px dentro de 320 px; selección lo cierra. Capturas J02 en el directorio de evidencias. Sin deploy ni escrituras compartidas.
