# V23 B05 — Contadores de mensajes y notificaciones de la cabecera

Estado: implementación y revisión locales.

Se aprovechan los contadores reales existentes. Messages incluye mensajes sin leer y solicitudes de contacto de la bandeja, como la implementación de mensajería existente; Notifications consulta las notificaciones del visor autenticado. No se copian los valores ficticios 3 y 7 del prototipo.

Se igualan las acciones de cabecera móvil a 44 px, sus iconos a 23 px y los indicadores a 18 px con texto de 10,5 px. Los contadores conservan sus etiquetas accesibles completas aunque la presentación visual use los límites compactos ya existentes (99+ y 9+).

Se corrige un fallo de exactitud: la consulta de mensajes convertía errores de RPC o lecturas de respaldo en cero. Ahora los propaga, el endpoint responde con error y la cabecera puede seguir disponible sin afirmar que no hay pendientes. El estado de contador no disponible se expone en la etiqueta accesible; Notifications distingue una lista no disponible de una lista vacía. Un refresco correcto recupera el estado normal. No se añade un botón ni una acción visible.

## Verificación

Ocho pruebas controladas: suma de mensajes/solicitudes para el visor correcto, notificaciones del visor, 401 sin sesión, errores de endpoints, cero sin badge, positivos/valores grandes con etiqueta completa, estado no disponible y propagación de fallos de la consulta real. Ejecución: node --test scripts/test-v23-header-counts.cjs.

En navegador, con sesión demo existente, los dos endpoints reales devolvieron éxito y cero, de acuerdo con las etiquetas visibles sin badges. No se enviaron mensajes, no se crearon notificaciones y no se marcaron datos compartidos como leídos para fabricar una evidencia positiva. Las suscripciones y refrescos existentes se conservan.

Cierre: ESLint, TypeScript y compilación optimizada correctos. En la compilación final, móvil de 390 px: acciones de 44 px e iconos de 23 px, ambos indicadores reales a cero, sin desbordamiento horizontal. Evidencia: docs/assets/v23-b05/mobile-header-counts.jpg. La actualización por eventos se conserva; no se generaron datos remotos para simularla.
