# V23 P11 — Conexiones, contactos en común y Connect/Message

Base implementada y verificada; pendientes activación de mutuals y acción del contador propio.

Cabecera de tres perfiles conecta MutualConnectionsButton al RPC existente según sesión; propietario lee cantidad exacta de conexiones accepted, con lectura fallida desconocida (—). Message visible pero deshabilitado y con explicación al no existir conexión; enlace a conversación solo si accepted. Perfil propio sin Message. El cambio de estado de Connect sigue el flujo existente: nota opcional 300 caracteres, Cancel/Send request y estados de invitación.

Incidencia de referencia: el botón de 412 conexiones propias llama openMutualConnections(0), que devuelve los contactos de PERSONS[0], ajenos al propietario. Se deja contador real de lectura sin inventar un destino/ventana ni reproducir datos falsos. La acción exacta propia queda pendiente. La pestaña People existente sigue disponible.

Pruebas: dos casos nuevos de Message/resumen; 120 casos de páginas; rutas existentes de conexiones e invitaciones (permisos, nota, conflictos, carreras, cancelación, aceptación, rechazos), RPC de mutuals y SQL real de identidad y orden. Compilación y TypeScript correctos. Modal con contacto simulado y Message deshabilitado comprobados en navegador. [Captura](assets/v23-p11-isolated-mutual-connections.jpg).

Sin solicitudes ni mensajes enviados a miembros reales. Rollout WELDOO_NETWORK_MUTUALS_V21_ENABLED pendiente de verificar en destino.
