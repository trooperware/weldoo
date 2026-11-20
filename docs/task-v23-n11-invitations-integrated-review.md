# V23 N11 — Validación completa de la pantalla de invitaciones

Revisión integrada terminada; cierre pendiente de Send message de N09 y activación de contactos comunes.

112 comprobaciones pasan sin fallos: conjunto V23 y pruebas de directorio, filtros, API/SQL de invitaciones y conexión integrada por tres roles. Build/TypeScript, lint de componentes/lectores/rutas/tests cambiados y espacios correctos. La suma de las filas del registro coincide con su total y la pausa de AC05 está excluida.

Servidor local actualizado con la compilación final. Navegador real: Received (0) muestra No pending invitations; Sent (1) conserva la invitación existente, fecha y Withdraw, que no se pulsó. No se crean datos para forzar estados. 320/390/760/761/960/961/1440 sin desbordamiento; barra lateral desde 961px. Dimensión normal restaurada. Evidencia assets/v23-n11-invitations-application.jpg.

Navegador aislado: resumen/listas largas, Send message deshabilitado, ampliación a 25, recuperación de error y Accept/Ignore/Withdraw con contadores confirmados. A 320px, Ignore y Accept miden 40x40 y mantienen sus nombres accesibles; sin controles Refresh/Previous/Next. Evidencia assets/v23-n11-mobile-invitations.jpg.

La pantalla no se anuncia completa: falta permitir de forma definida el envío de mensaje ligado a una invitación pendiente (el contrato actual lo deniega); no se inventa aceptación automática ni una apertura general de mensajería. Contactos comunes comparten la activación pendiente N06. Ninguna relación/mensaje real se ha alterado.
