# V23 P04 — Edición y presentación de About

Presentación y persistencia revisadas; editor exacto pendiente de P01. Se comprueba en el navegador de referencia que Edit del bloque About profesional abre Edit profile con los mismos campos de cabecera, incluido Company y Bio; no hay un editor separado de solo About. Se conserva ese alcance y no se introduce un diálogo ni un botón de guardado diferente.

About presenta el texto guardado respetando saltos de línea y se ajusta a interlineado 1.7 de la referencia. La edición continúa apuntando al formulario existente con ancla Bio/Description. El editor de cabecera exacto requiere resolver Company/empleador en P01; por ello no se anuncia P04 como terminada.

Se repite test-v21-profile-integration con PostgreSQL temporal: las rutas reales guardan y recuperan About multilínea para Professional, Company y School, mantienen sus pestañas y la navegación de identidad. Se corrige la preparación de esa prueba para incluir la migración existente 0036, necesaria al hidratar el feed; no es un cambio al esquema compartido. Pasan también 120 casos de páginas por propietario/visitante/rol y lint. No se guardan cambios en perfiles reales.

La revisión de P06 precisa el caso de organizaciones: About de Company/School abre Edit organisation details (distinto del encabezado), con nombre, sector, ubicación, website y About. Su réplica queda ligada a P06, no al campo Company del profesional.
