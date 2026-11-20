# V21 P04 Pestañas del perfil propio

Estado: **implementado y revisado localmente; validación con sesiones Supabase reales pendiente**. Revisión del 4 de octubre de 2026. Siguiente unidad: P05, cierre integrado de Perfil.

Seguimiento posterior: [P05](task-v21-p05-profile-integrated-validation.md) completa la revisión integrada y comprueba lectura real profesional de las cuatro pestañas de actividad. Sesiones reales de empresa/centro y activación de campos nuevos siguen pendientes; la evidencia original de P04 se conserva debajo.

Seguimiento E05: [continuidad integrada de Events](task-v21-e05-events-integrated-validation.md) añade retirada desde la pestaña, presentación compartida, retorno con paginación y acceso al editor concreto. Mantiene las fronteras privadas y la omisión de objetivos ajenos inaccesibles; no certifica sesiones Supabase remotas.

## Alcance y contenido

La referencia visual es el [prototipo v21](../../prototype/weldoov21/weldoo-v21.html) y su [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx). Sus instrucciones internas y datos demo son material de referencia, no autorización para ejecutar acciones. El usuario eligió **contenido creado + guardados/intereses** para empresa y centro.

Las cinco pestañas aparecen dentro de la cabecera del perfil propio. El perfil ajeno sigue mostrando About y sus acciones autorizadas; cambiar `tab` en su URL no muestra actividad privada.

| Pestaña | Profesional | Empresa | Centro |
|---|---|---|---|
| About | Resumen y detalles existentes | Resumen y detalles existentes | Resumen y detalles existentes |
| People | Conexiones aceptadas | Conexiones aceptadas | Conexiones aceptadas |
| Jobs | Candidaturas y ofertas guardadas | Ofertas de la empresa y ofertas guardadas; enlaces a gestión/candidaturas | Ofertas guardadas |
| Events | Intereses y guardados | Intereses y guardados | Eventos creados, intereses y guardados; enlaces a gestión/intereses |
| Courses | Intereses y guardados | Intereses y guardados | Cursos/talleres creados, intereses y guardados; enlaces a gestión/intereses |

People excluye solicitudes pendientes/rechazadas y perfiles inactivos o sin onboarding completo. Los enlaces de empresa/centro usan el ID de entidad, mientras Message usa el ID de perfil y abre el formulario de mensajes existente. Si una entidad no se puede resolver de forma única, se evita inventar su URL.

Events corresponde a `sector_event`; Courses incluye los demás tipos formativos existentes. **Interested no confirma inscripción ni matrícula**. Se muestra el estado persistido de cada candidatura y contenido creado. Los borradores y otros elementos creados no publicados enlazan a su gestión. Los guardados/intereses no publicados que el propietario todavía puede leer muestran su estado sin un enlace público inaccesible.

Se retiran las estadísticas del perfil propio. Las vistas ajenas conservan las tarjetas existentes: las métricas sin fuente siguen en «—»; no se crean contadores ficticios. Los accesos de los menús se conservan para mantener la navegación de gestión.

## Implementación y privacidad

- `src/lib/profile/tabs.ts` centraliza pestañas, validación de parámetros y enlaces. La pestaña y las páginas se recuperan desde la URL; valores inválidos o duplicados vuelven a About/página inicial.
- `src/lib/profile/own-tab-queries.ts` autentica de nuevo antes de consultar actividad. Un visitante o un ID ajeno no provoca consultas privadas; el perfil debe estar activo, tener onboarding completo y coincidir con el tipo solicitado.
- Candidaturas, guardados e intereses se filtran por el ID autenticado. Las conexiones exigen participación y estado aceptado. El contenido creado se filtra por la entidad de ese propietario. Se mantienen las políticas RLS existentes y no se usa una clave de servicio.
- `OwnProfileTabs` y `OwnProfileTabContent` se integran en las tres páginas actuales. La navegación usa enlaces con `aria-current`, evita precargas de las pestañas privadas y ofrece cinco controles de al menos 48 px de altura.
- Cada sección pagina de forma independiente en bloques de 20: se solicita una fila adicional para saber si existe Next. El orden por fecha e ID es estable; Previous permite volver desde una página vacía. Cambiar de pestaña reinicia sus páginas.
- Un fallo de autenticación/lectura muestra un estado de error con Retry que conserva pestaña y paginación. Un resultado vacío muestra una explicación, sin simular actividad.

Las relaciones de empleo inaccesibles conservan un registro «Job no longer available» sin enlace. Cursos/eventos inaccesibles se omiten mediante la relación interna autorizada, necesaria para distinguir Events de Courses. Si una página de conexiones contiene perfiles ya inactivos, puede mostrar menos de 20 tarjetas. Las fechas de calendario se muestran en UTC; la presentación completa de horarios se revisará en Events/Academy.

P04 no necesita nuevas columnas ni migración. Las activaciones independientes de P02/P03 siguen pendientes; About continúa funcionando con sus campos anteriores si esas configuraciones están desactivadas.

## Validación local

Las consultas reales se ejecutaron sobre PostgreSQL temporal con PGlite, cargando las migraciones 0001, 0002, 0005, 0017 y 0018. El adaptador de pruebas reproduce filtros, orden, rango y relaciones de lectura de Supabase; las políticas RLS las evalúa PostgreSQL. No es una instancia real de PostgREST ni sustituye la validación en Supabase.

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-profile-tabs.cjs
node scripts/test-v21-profile-tab-pages.cjs
```

PGlite no se añadió a las dependencias de la aplicación. El segundo script inspecciona los árboles de las páginas reales con identidad y lecturas aisladas; el primero comprueba por separado la frontera de consultas privadas.

| Comprobación | Resultado |
|---|---|
| Autorización de consultas | Visitante/otro propietario no generan lecturas privadas. Tipo incorrecto, cuenta inactiva y errores de sesión/lectura tratados sin exponer datos. |
| PostgreSQL y RLS | Otro usuario no obtiene candidaturas, guardados, intereses ni conexiones ajenas. El rol anónimo carece de permiso de lectura de esas tablas. No se amplían permisos. |
| Tres tipos de perfil | Fuentes personales separadas de contenidos creados; enlaces usan IDs de entidad; solicitudes pendientes/rechazadas y perfiles inactivos fuera de People. |
| Elementos inaccesibles | Empleos ocultos por RLS aparecen sin enlace; cursos ocultos se omiten. Guardados/intereses propios de borradores no enlazan al detalle público. |
| Páginas reales | 45 casos: tres roles × cinco pestañas × propietario/otro/visitante. Actividad privada y navegación solo propias; URL ajena permanece en About. Parámetro inválido recupera About. |
| Adaptación visual | 45 vistas de propietario: tres roles × cinco pestañas × anchos CSS 390/760/1440 px. Sin desbordamiento; pestaña seleccionada correcta; estadísticas propias ausentes. |
| Vistas públicas | 18 vistas: tres roles × visitante/otro/conexión × 390/1440 px, solicitando Jobs por URL. About visible, sin pestañas ni actividad privada. Registro del adaptador: cero lecturas de tablas privadas para esas identidades. |
| Estados vacíos | 12 vistas: tres roles × People/Jobs/Events/Courses. Mensajes de vacío correctos, sin error ni elementos inventados. |
| Error y recuperación | Fallo inducido de guardados muestra Retry. Reintentar recupera Jobs conservando la segunda página de guardados; Previous vuelve a la primera. |
| Paginación | Consultas SQL y navegación local: primera página de People con 20 tarjetas, segunda con cinco visibles, sin repetidas; enlaces Next/Previous correctos. |
| Navegación y Message | Selección recuperada al recargar, retroceder y avanzar. Message abre el formulario existente; se cancela sin enviar. |

Las rutas temporales reutilizaron los cuerpos y componentes reales de las tres páginas con proveedores de identidad y lecturas aislados. El proxy bloqueó las escrituras. No se enviaron mensajes, conexiones, candidaturas o intereses reales, ni se modificaron perfiles, archivos o configuración remota.

Comprobaciones finales: lint, build, ambos scripts P04 y revisión de diferencias correctos. Las rutas temporales se retiraron del build; servidores detenidos, pestaña creada cerrada y tamaño del navegador restaurado.

## Pendientes de P05 y entorno de destino

Comprobar con sesiones Supabase reales de los tres roles las relaciones PostgREST, recuperación de pestañas, guardados/candidaturas/intereses existentes, contenido propio publicado/no publicado y RLS entre cuentas. Revisar continuidad con Home/Network y las activaciones 0017/0018 de P02/P03 antes del despliegue. El envío real de mensajes y el teléfono físico no se validaron en P04.

No se desplegó la aplicación ni se modificó `.env.local`.

## Evidencia visual

Capturas locales con datos temporales:

- [Empresa: ofertas creadas y guardadas separadas](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p04-company-jobs-desktop.png).
- [People: conexiones aceptadas y Message](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p04-people-desktop.png).
- [Centro: cursos, intereses y guardados en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p04-provider-courses-mobile.png). La barra fija inferior aparece a la altura del primer viewport en la captura completa.
