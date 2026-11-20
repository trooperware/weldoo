# V23 H02 — Estado Open to work y Hiring en la tarjeta de perfil

Estado: lectura y presentación disponibles implementadas; cierre completo pendiente de la persistencia de Hiring.

La tarjeta muestra Open to work solo cuando el perfil profesional propio guarda availability=open_to_opportunities. Available y Not available no se convierten en ese distintivo. La lectura de portada y disponibilidad se realiza en paralelo y siempre por el perfil propietario de la sesión.

Para Company y School, Hiring se lee exclusivamente del current_status declarado cuando el despliegue existente de organización está habilitado. No se infiere de ofertas ni del rol de la cuenta. Con WELDOO_ORGANISATION_PROFILE_V21_ENABLED desactivado no se consulta una columna posiblemente ausente y no se muestra un estado supuesto. No se cambia ese indicador ni se aplica una migración remota.

El prototipo también permite Hiring para un perfil Professional, pero el modelo actual solo tiene el enum de disponibilidad available/open_to_opportunities/not_available. Esa persistencia requiere resolver P07; no se reutiliza una disponibilidad distinta para fingir Hiring. El cierre de H02 queda pendiente de ese dato y del despliegue de estados de organización.

Cinco pruebas sobre el helper y componente reales: disponibilidad profesional guardada, Hiring de Company/School habilitado, despliegue desactivado, fallos/filas de otro propietario y presentación sin añadir acciones. Incluyen regresión del destino propio de Edit profile. Ejecución: node --test scripts/test-v23-home-profile-card.cjs. Sin altas, cambios de perfil ni escrituras de datos compartidos.

Cierre local: ESLint, TypeScript y compilación optimizada correctos. En navegador, la tarjeta real de Demo User muestra Open to work a partir de su disponibilidad guardada. Evidencia: docs/assets/v23-h02/home-profile-status.jpg. Hiring de los otros casos se comprueba con datos controlados y no se anuncia habilitado en el entorno real.
