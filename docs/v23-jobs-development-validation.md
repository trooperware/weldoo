# V23 Jobs — Validación de desarrollo

J11–J15 completadas en desarrollo, 24/10/2026. J07/J09/J10 también resuelven sus dependencias de adjuntos y School en J11. No implica despliegue ni aceptación del cliente.

Entorno independiente: aplicación 127.0.0.1:3218, Supabase local 54321, cuentas ficticias Company/School/Professional, sin datos de producción. Migraciones 0001–0053 comprobadas en PostgreSQL real. Build completa en carpeta aislada; ESLint y TypeScript correctos. Pruebas SQL/API, privacidad, roles, paginación y regresión de feed/perfil correctas.

Navegador: subida TXT, desado de borrador, publicación sin duplicar, descarga con hash idéntico; School publica y gestiona sus ofertas; modal desktop/móvil, Cancel, error/reintento y borrador→publicada; ocultar/mostrar/eliminar y retirar Saved; anuncio único al feed; candidatura Professional→School con Applied deshabilitado.

Activación remota pendiente, en este orden: 0049_job_attachments, 0050_jobs_v23_form, 0051_jobs_school_ownership, 0052_job_visibility, 0053_job_feed_announcements. Después del preflight y copia comprobada: WELDOO_JOB_ATTACHMENTS_V23_ENABLED, WELDOO_JOB_FORM_V23_ENABLED, WELDOO_JOB_VISIBILITY_V23_ENABLED y WELDOO_JOB_FEED_V23_ENABLED. Se conservan los flags técnicos y salariales v21 existentes.

Los documentos desvinculados permanecen privados; no hay limpieza automática aún. La retirada de una oferta usa estado removed para conservar relaciones; no se reabre desde los endpoints normales. Los anuncios son textos históricos de primera publicación y no se duplican al editar/mostrar. Applicants se desarrolla en C01–C05.
