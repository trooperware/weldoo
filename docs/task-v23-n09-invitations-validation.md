# V23 N09 — Resumen de invitaciones y listado de recibidas y enviadas

Listado y resumen implementados y probados en local; Send message antes de aceptar queda pendiente por contrato de permisos.

Hallazgo funcional confirmado en navegador y renderReceivedList del prototipo: Ignore/Accept solo aparecen en el resumen de Network; Manage invitations → Received tiene nota y Send message. Sent tiene fecha y Withdraw, con mutuals sin acción. Se corrige esta diferencia, se separa rol/empresa y se retiran enlaces de nombre, Back to Network y paginación extra. El resumen muestra hasta tres y cuenta todas. Received/Sent conservan contadores y selección accesible; la lista amplía páginas de veinte sin duplicar.

El servicio actual y los triggers de 0020 exigen conexión aceptada. El HTML de referencia solo simula el envío pendiente con temporizador. No se inventa aceptación automática ni una excepción de permisos más amplia. Send message se presenta deshabilitado con explicación, pendiente de resolver el envío previo a aceptar. No se considera esta funcionalidad completada. Evidencia del modal de referencia assets/v23-n09-invitation-message-reference.jpg.

Corregido un fallo real de paginación: Received con más páginas que Sent podía fallar por PGRST103/416 en la dirección agotada. Se consulta su contador y se conserva la página válida; los fallos reales siguen propagándose.

API privada nueva /api/network/invitations: sesión activa/completa, dirección y límites validados, notas limitadas al actor, cache private/no-store. SQL desechable con los tres roles: ambas direcciones, actor no elegido por URL, 20+2 únicos cuando la otra pestaña solo tiene uno, invitado/inactivo/invalidación/error correctos. TypeScript/lint pasan y la suite anterior de conexiones sigue correcta.

Navegador aislado: resumen de tres con contador 25 y Show all, Received con 25 tras ampliación y sin Previous/Next, Send message deshabilitado, Sent con fecha/Withdraw y sin Send message. Evidencia assets/v23-n09-invitations-sent.jpg. Sin solicitudes ni mensajes reales.
