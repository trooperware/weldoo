# Revisión responsive v21 · 20/10/2026

Problema reproducido en el candidato r2 a360px: la portada de prueba contiene texto y el título HTML se dibuja encima, mezclando ambos. No es un título HTML duplicado. La imagen de prueba permanece sin alterar para comprobar el caso real de portada con texto.

Corrección local en src/app/events/[courseEventId]/page.tsx: hasta860px la portada21:7 ocupa una fila propia y el bloque de título, etiqueta y metadatos una segunda fila opaca. Desde861px se conserva la composición superpuesta de escritorio. La altura crece con títulos largos. Sin cambios en consultas, controles ni permisos.

Corrección en src/components/events/events-listing.tsx: ocultar hasta600px el rótulo SVG decorativo de la portada automática, que se cruzaba con la insignia de fecha; el título accesible de la tarjeta permanece visible.

Verificación visual local con el mismo evento y portada publicados. Anchuras320,360,600,768,860,861,1280: scrollWidth igual a clientWidth en las siete muestras. Hasta860 el título empieza después de terminar la imagen (medidas guardadas en ../.tmp/releases/2026-10-20-v21-s01-r2/responsive-measurements.json). Events y Academy revisados visualmente a320px: tarjetas sin solapamiento de textos. El visor local usa configuración de discovery distinta a r2; no se presenta como validación de todos los filtros publicados. No se ha completado auditoría responsive de todos los formularios y apartados.

Antes/después360: v21-responsive-event-before-360.png y v21-responsive-event-after-360.png en carpeta de evidencias de esta conversación. Cambios todavía NO publicados en Vercel ni en weldoo.vercel.app. Sin SQL nuevo. Tres contenidos de prueba siguen publicados temporalmente; candidatura, tres guardados y dos intereses del profesional están confirmados; faltan recepción en empresa/centro y archivo/cierre obligatorio de los tres registros. No reiniciar ni recrear las pruebas al continuar.
