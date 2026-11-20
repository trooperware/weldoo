# V23 N02 — Búsqueda y selección All, Professional, Company y School

Implementada y verificada en local. Se mantienen los cuatro tipos exactos y la búsqueda existente con Enter, conservando texto/filtros al cambiar tipo y volviendo a la primera página. Se retira el botón Search network que no aparece en V23; el icono de búsqueda es decorativo. Campo móvil a 16px. El input del HTML de referencia carece de manejador de búsqueda: se conserva la capacidad ya existente sin añadir controles.

Navegador real: School muestra sus dos entidades; al buscar Welding queda Welding Academy. Cambiar Company/Professional/All conserva Welding y muestra estados vacíos o la coincidencia correspondiente. Se esperó a cada URL y selección activa antes de evaluar resultados. Pruebas de consultas reales con cliente controlado: identidad, exclusión propia, paginación, filtros y errores correctos; lint correcto. La presentación final compilada se revisa en N08.
