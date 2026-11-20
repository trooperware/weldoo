# V23 J10 — Actividad Jobs del perfil según el tipo de cuenta

Presentación implementada y comprobada el 24/10/2026. Professional: Saved y Applied; Company: Posted y Saved, con Post a job y acceso de edición. School conserva Saved y avisa de la creación pendiente, sin simular ofertas. El cierre de School depende de J11; acciones completas de gestión en J12/J13/C01.

Tarjetas con logotipo, empresa/localización, modalidad/contrato; sin etiquetas técnicas, fechas de candidatura incorrectas ni estados de selección ajenos a esta vista. Totales exactos del propietario, páginas independientes de 20 y recuperación de páginas fuera de rango. La ruta antigua /saved/jobs conduce al mismo perfil propio.

Navegador: Demo User muestra Saved (2) y Applied (3), a 390 px sin desbordamiento. Al cambiar About → Jobs apareció un fallo previo: Experience y Education compartían la clave [] cuando ambas estaban vacías. Se distinguen sus claves; ahora hay una sola sección Experience y ninguna se arrastra a Jobs.

Pruebas SQL aisladas: límites de acceso de los tres roles, información privada, totales 25/24, dos páginas sin duplicados, página 999 recuperable y metadatos reales. ESLint y TypeScript correctos. Captura ../../.tmp/v23-jobs-review/j10-profile-mobile.png. Cambios UI locales sin desplegar.
