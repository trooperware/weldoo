# V23 J01 — Composición y tarjetas del listado de Jobs

24/10/2026. Composición implementada y comprobada en desarrollo; no publicada en el despliegue de activación anterior.

Referencia: HTML v23 abierto en navegador, Jobs de escritorio a 1280 px. Las tarjetas muestran logo, título, empresa, ubicación/modalidad/contrato, salario y antigüedad. No muestran chips técnicos. El título global y contador no son visibles; se conserva un encabezado accesible. Distribución lista/detalle: 40/60.

Cambios: retirada de chips técnicos de la tarjeta sin borrar requisitos; contrato junto a ubicación y modalidad; título truncado con texto completo accesible; encabezado visual retirado y columnas 40/60. Se conservan importes y fechas reales.

Verificación: selección de la segunda oferta actualiza URL, resaltado y detalle. ESLint del archivo y comprobación TypeScript completos correctos. Evidencia: `../../.tmp/v23-jobs-review/j01-desktop.png`. Servidor de desarrollo existente: http://127.0.0.1:3206/jobs.

J02 cubre filtros y J03 la composición móvil. La demo permite Post a job para Company y School; la aplicación todavía solo permite Company: dependencia de permisos/modelo para J11, sin añadir un control sin funcionamiento. El detalle contiene todavía diferencias que corresponden a J05–J09.
