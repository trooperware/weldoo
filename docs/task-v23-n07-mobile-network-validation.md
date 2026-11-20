# V23 N07 — Presentación móvil del directorio Network

Implementada y verificada en local. Dos columnas hasta 960px y cuatro desde 961px. Márgenes móviles de 16px, separación de 10px, portada 52px y avatar de 72px superpuesto 36px, borde blanco y radio 16px. Nombre 15px y rol 12.5px; textos largos parten líneas sin recortarlos. Desde 761px se recuperan portada 60/avatar 80 y tipografía de escritorio. Barra lateral y ancho de página coordinados con los 961px.

Se retiran los botones Previous/Next y contador de página añadidos por la versión anterior: el directorio amplía automáticamente sus resultados mediante GET /api/network, conservando filtros y deduplicando por tipo/ID. Errores de ampliación mantienen los elementos anteriores y ofrecen reintento. El servidor obtiene el visitante de la sesión, valida selección y límites y devuelve private/no-store. La primera carga conserva sus errores independientes de invitaciones/directorio.

Prueba de la API real con cliente de lectura controlado: páginas 12/12/10, 34 únicos, exclusión propia y actor no falsificable por URL, tipos, visitante, caché privada, límites/duplicados/fallos correctos. TypeScript/lint/build pasan. Navegador aislado: 320/390/760/761/960/961/1440 sin desbordamiento; transición 52/72 a 60/80px y dos/cuatro columnas correcta. Ampliación falla conservando 12 y recupera 13 únicos a pesar de duplicados entrantes. A 320px: modal de siete grupos mide 288px con pie visible; Connect mide 288px, nota 16px y solo Cancel/Send request. Restaurada dimensión normal.

Las medidas de tarjetas anteriores se verifican en el entorno aislado; la composición completa de página compilada se comprueba en N08. Evidencia assets/v23-n07-mobile-network.jpg. No se han enviado conexiones reales ni alterado datos de la comunidad.

Seguimiento E04: se incorpora el encabezado People que añade la capa móvil final del prototipo. Su breve corrección está contabilizada en E04, sin tiempo duplicado.
