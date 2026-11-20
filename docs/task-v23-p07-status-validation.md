# V23 P07 — Selector de estado actual del perfil

Implementado en local. Activación pendiente de 0039 y WELDOO_PROFILE_STATUS_V23_ENABLED.

Referencia comprobada en navegador: Professional ofrece No status, Open to work, Hiring; Company/School solo No status y Hiring. Selección inmediata, sin guardar adicional. Selector exclusivo de propietario; visitantes solo ven la insignia guardada. Menú mediante portal para no recortarse con la cabecera, cierre exterior/Escape, flechas/Tab y retorno del foco.

La nueva migración incorpora estado profesional independiente de disponibilidad y copia la disponibilidad existente una sola vez. RPC de propietario activo/completo, sin identidad elegible por cliente. Organizaciones conservan su campo de 0018. Home refleja el mismo estado; No status prevalece aunque la disponibilidad siga abierta. El rollout apagado no consulta la nueva columna. No se han modificado datos compartidos ni aplicado migraciones.

Validación: nueve pruebas de HTTP/Home, SQL real aislado por tres roles (restricciones, valores inválidos, invitado/inactivo y disponibilidad conservada), 120 casos de páginas existentes, TypeScript, lint dirigido, diff y compilación correctos. Navegador aislado: selección inmediata, opciones por rol, Escape y foco tras desame. [Captura](assets/v23-p07-isolated-status-selector.jpg).
