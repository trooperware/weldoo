# V23 E01 — Composición y tarjetas del listado de Events

Tarjetas implementadas y verificadas en local. Comparadas las seis tarjetas de referencia en navegador: imagen/portada, In person o Virtual sobre imagen, fecha, título, ubicación en texto y View details. Se retiran el bloque grande día/mes, el enlace/avatar del organizador y las etiquetas adicionales del cuerpo. La tarjeta sigue abriendo el detalle real, sin menú ni asistencia inventados. La lectura de organizador sigue disponible para el detalle; no se elimina de datos.

Lectura legacy y discovery comparten las tarjetas para evitar diferencias de presentación con rollout apagado. Se preservan portadas existentes/fallback, fechas válidas y texto largo sin fabricar ubicaciones o plataformas.

SQL desechable con visitante y tres roles: solo eventos publicados, cursos/borradores excluidos, orden cronológico/null-last y lectura acotada. Render: enlace al detalle y badge, ausencia de enlace al organizador, fecha/ubicación ausentes y texto largo correctos. Se actualizan las expectativas históricas de tarjeta al contrato V23. TypeScript/lint pasan. Navegador aislado: seis eventos presenciales/virtuales sin enlaces extra. Evidencia assets/v23-e01-event-cards.jpg. La vista móvil destacada/compacta se implementa en E04; filtros en E02.
