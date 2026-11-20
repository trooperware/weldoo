# V23 J09 — Validación completa del detalle de Jobs

Revisión integrada el 24/10/2026. J05, J06 y J08 comprobadas en desarrollo. J07 dispone de soporte y pruebas aisladas, pero el cierre del bloque depende de la carga real de adjuntos en J11 y su activación.

Comprobaciones: detalle del listado/ruta directa, escritorio/móvil y umbral 760/761 px, candidatura existente desactivada, oferta nueva con Apply now, apertura/cancelación del diálogo, Escape hacia Jobs y restauración del desplazamiento. No errores nuevos del navegador desde el inicio de J08.

Corregida la identidad del botón Save cuando cambia el estado confirmado por el servidor: las versiones de escritorio/móvil se reconstruyen con el guardado actual tras refrescar, evitando conservar un estado anterior al cambiar de tamaño.

Pruebas de presentación, APIs reales sobre SQL aislado (roles, plazo, duplicados, cambio de sesión, permisos y guardado), adjuntos/RLS/descarga, ESLint de Jobs y TypeScript correctos. Sin nuevas candidaturas, notificaciones ni guardados de prueba en producción.

Pendientes: J11 para el recorrido completo de adjuntos; datos demo de diseño almacenados en campos técnicos de soldadura deben revisarse por contenido, sin reinterpretarlos automáticamente. Cambios UI locales sin desplegar.
