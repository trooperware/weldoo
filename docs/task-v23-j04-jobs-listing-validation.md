# V23 J04 — Validación completa del listado de Jobs

Validación del bloque J01–J03 realizada el 24/10/2026 en desarrollo.

- Navegador: listado de 14 ofertas; selección de tarjeta actualiza el detalle; búsqueda Siemens produce un resultado; TIG + Freelance produce un resultado; limpiar el avanzado conserva el tipo de contrato; selección salarial múltiple conserva ambos tramos y muestra el estado vacío sin error.
- Móvil: búsqueda y filtros horizontales, panel inferior con selección persistente y Escape; retorno desde el detalle conserva Freelance. Sin desbordamiento a 390, 761 y 1280 px; columnas 40/60 desde 761 px.
- SQL aislado: filtros técnicos OR/AND, privacidad por roles, búsqueda de comodines literales, esborradores excluidos, totales superiores a 100 y páginas disjuntas. La función salarial actualizada se prueba también con 45 ofertas en tres páginas y dos tramos solapados: ninguna oferta duplicada.
- ESLint y TypeScript correctos tras resolver una referencia de icono durante la extracción del menú móvil. Ningún error nuevo de navegador tras esa corrección; el registro conserva el error histórico resuelto.

Pantalla preparada para revisión local. No constituye validación de J05–J15 ni publicación de la interfaz. School/Post a job pertenece a J11; salarios antiguos requieren indicar su periodo; paginación se conserva para que los catálogos reales de más de 20 ofertas sean accesibles (el HTML demo muestra solo ocho). Evidencias: ../../.tmp/v23-jobs-review/j04-desktop.png y j03-mobile-list.png.
