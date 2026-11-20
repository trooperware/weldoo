# V23 N08 — Validación completa de la pantalla Network

Revisión integrada terminada; cierre de pantalla pendiente de campos/activaciones de N01/N03/N04/N06.

Build de producción y TypeScript correctos. Suite integrada: 110 comprobaciones, 109 pasan y la aserción histórica SQL que excluía certificados solos requiere el nuevo resultado V23. Actualizada esa aserción y verificada de nuevo: tres perfiles, inactivos excluidos y skill original sigue false. Se añade y pasa una prueba SQL específica de Business/overlap con Company, School, tres roles, visitante y exclusión propia. No se ocultan fallos ni se cambia la expectativa a una regla inventada: la referencia explícita es skill OR certification.

Las pruebas de conexiones integradas ejecutan cancel/reject/accept, People privado, destinatarios autorizados, desconexión/reconexión e historial reutilizado para los tres roles en PostgreSQL desechable. API de directorio y filtros/identidad comprobados. Sin cambios remotos.

Servidor local reiniciado con la compilación actual. Navegador real: 320/390/760/761/960/961/1440 sin desbordamiento; ancho de tarjeta 139/174/279/292/292/156/207.75px. Barra lateral oculta hasta 960 y visible desde 961; no hay Previous/Next ni Search network. Carga automática alcanza 21 perfiles únicos sin errores. School+Welding con Enter muestra Welding Academy sin botón extra. Evidencia assets/v23-n08-network-application.jpg. Dimensión normal restaurada.

Pendientes: empleador profesional P01; activar estados/roles/tipos de negocio/mutuals; modelar competencias de organización para que All y Business+competencias alcancen paridad completa. No se anuncia Network como pantalla completamente aceptada hasta resolverlos. Invitaciones se valida por separado en N09–N11.
