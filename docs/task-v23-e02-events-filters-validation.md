# V23 E02 — Búsqueda y filtros de tipo, fecha, país, ciudad e idioma

Implementados y verificados en local; discovery sigue pendiente de activación 0022.

La barra contiene Type, Date, Country, City, Language y Search events. Selección única, Clear en los desplegables correspondientes, fechas From/To y búsqueda con actualización diferida; se conservan selección/URL/página al combinar y se vuelve a primera página al filtrar. Retirados Find a city, Use custom city, Location opcional, botón global Clear filters, Clear extra de Date, cierre móvil extra y textos UTC de implementación. Los valores de país/ciudad/idioma proceden de datos reales; no se copian ubicaciones demo.

La vista compatible sin discovery usa ahora la misma barra; Type y búsqueda funcionan sobre la lectura existente. Date/Country/City/Language y Calendar se muestran no disponibles hasta activar su fuente, evitando consultas falsas o vacías. La configuración se mantiene sin cambios.

SQL existente, visitante y tres roles: combinación antes de paginar, 1205 coincidencias, facetas públicas, fecha solapada/inclusión de medianoche, bisiesto/cambio de año, escapado literal, parámetros repetidos/inválidos y fallo recuperable pasan. La escritura de metadatos sigue limitada al propietario School. TypeScript/lint correctos.

Navegador aislado: Virtual reduce seis tarjetas a tres; Spain → Barcelona → English conserva filtros; Search Review event 2 deja una. From/To válidos llegan a URL; From posterior a To muestra error sin perder selecciones, se corrige y Escape cierra. City solo muestra opciones/Clear, sin campos ni acciones extra. Evidencia assets/v23-e02-events-filters.jpg. Ningún evento real modificado.
