# V23 N06 — Contactos en común desde tarjetas y perfiles

Implementados y verificados en local; activación del RPC existente pendiente. Tarjetas y perfil ajeno comparten la misma lectura autenticada, conservando UUID de cuenta y la identidad de entidad Company/School. El contador propio mantiene su pendiente P11; no se rellena con una muestra del prototipo.

Modal ajustado a 480px, contador bajo el título, avatar 44px y nombre/rol. Retirados descripción adicional y enlaces de miembros que no aparecen en la referencia. La lista de hasta 420px carga progresivamente sin Previous/Next ni contador de página. Se deduplican las filas y un fallo al ampliar mantiene las anteriores y permite reintentar. Vacío: No mutual connections found.

SQL desechable: pasan identidad canónica nombre/logo/ruta de entidad frente a People/Message, fallback sin entidad única, orden antes de paginar 20/3, límites/auth/privacidad y contador actualizado al retirar una conexión. También pasan intersección aceptada/activa, 25 personas 20/5, RLS y transiciones de participantes.

Navegador aislado: primera carga 20; segunda falla, mantiene 20; reintento alcanza 25 únicas pese a un duplicado del servidor simulado. No hay enlaces de miembros ni botones de paginación. Solo Close en el resultado correcto. Evidencia assets/v23-n06-mutual-connections.jpg. Se conserva rollout apagado y no se modifican relaciones reales.
