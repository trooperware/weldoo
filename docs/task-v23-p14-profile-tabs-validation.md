# V23 P14 — Pestañas del perfil según propietario y tipo de cuenta

Navegación implementada y verificada en local.

Los tres tipos de cuenta muestran seis pestañas propias: About, Activity, People, Jobs, Events, Courses. Un perfil visitado muestra solo About y Activity. No se añade Products. Selección reflejada en URL, recarga y aria-current; enlaces de entidad conservan UUID de compañía/School, mientras actividad usa UUID de su cuenta propietaria. Parámetros de secciones privadas en perfil ajeno se normalizan a About.

Activity se integra en la misma cabecera/columna lateral, con consultas existentes compartidas para posts, comentarios, reacciones y Saved. La lectura pública obtiene solo publicaciones publicadas del perfil activo y padres publicados; filtra por identidad de la ruta y conserva permisos del visitante en las tarjetas. Saved se rechaza al visitante/invitado en servidor y API, incluso por URL. Categorías públicas según existencia de comentarios/reacciones; Saved solo propietario. Carga por tramos automática, sin botones de paginación añadidos.

La selección de Activity se separa en módulo sin dependencias de servidor para no llevar Supabase/headers a componentes cliente. La ruta antigua /activity conserva su contrato privado derivado de sesión.

Validación: dos pruebas de navegación/entradas inválidas, 12 casos nuevos de páginas Activity, 120 casos previos, SQL de pestañas, SQL privado de Activity y nueva suite SQL/API pública/privada por tres roles (10/2 sin duplicados, padres ocultos, categorías, permisos, no-store, Saved denegado y errores). TypeScript, lint y build correctos. Navegador: seis pestañas propias, navegación a Activity, cuatro categorías propias y About/Activity visitado con publicaciones reales; sin publicar ni modificar datos. [Captura](assets/v23-p14-own-profile-activity.jpg).

Las tareas AC revisarán presentación e interacciones de cada categoría de esta base compartida.
