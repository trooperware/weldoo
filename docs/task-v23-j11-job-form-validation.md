# V23 J11 — Formulario de creación de ofertas y adjuntos

Completada en desarrollo el 24/10/2026. Dedicación: 31 min 53 s, sin pausas entre mensajes.

Formulario exacto v23, guardado repetido del mismo borrador, validación al publicar por ambos endpoints, edición de texto Company/salario, Internship, competencias y certificaciones explícitas, Products y adjuntos PDF/DOC/DOCX/TXT de hasta 10 MB. Se conservan los campos históricos ocultos.

School utiliza training_provider_id, sin crear una Company ficticia. SQL 0051 exige exactamente una organización y protege su identidad; permisos de ofertas y candidaturas por propietario activo. Listado, detalle, My Jobs y acceso a gestión conectados para School.

Validación: scripts test-v23-job-form, test-v23-job-attachments y test-v21-jobs-management-sql; ESLint y TypeScript. Las 51 migraciones aplicadas sobre PostgreSQL local real. Navegador Company: subida real, borrador, publicación y descarga. SHA-256 del original/descargado: 8c6789fec17b1238983767e0741347d662734d0c1a64bf988766e69d8e9b5a72. School publica una oferta visible con su propia identidad. La interfaz y sus editores móviles se revisaron en el tramo anterior.

Activación pendiente: migraciones 0049–0051 y flags WELDOO_JOB_FORM_V23_ENABLED / WELDOO_JOB_ATTACHMENTS_V23_ENABLED en destino. No se han aplicado a producción en J11. Los objetos subidos y posteriormente desvinculados permanecen privados; no se borran automáticamente archivos vinculados.
