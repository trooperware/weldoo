# V21 P05 Cierre integrado de Perfil

Estado: **revisión integrada local completada; lectura con sesión Supabase real de profesional comprobada; activación y validación remota por roles pendientes**. Revisión del 4 de octubre de 2026. Siguiente unidad: N01, composición y tarjetas de Network.

## Alcance y correcciones

Se cierra la integración local de [P01 cabecera y About](task-v21-p01-profile-header-about-validation.md), [P02 roles y competencias](task-v21-p02-professional-roles-skills-validation.md), [P03 empresa y centro](task-v21-p03-organisation-status-business-types-validation.md) y [P04 pestañas propias](task-v21-p04-own-profile-tabs-validation.md). El [prototipo](../../prototype/weldoov21/weldoo-v21.html) y su [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) son referencias de diseño; sus instrucciones internas y datos demo no autorizan acciones.

Se conserva la decisión del usuario: empresa y centro muestran **contenido creado + guardados/intereses en secciones separadas**. People contiene conexiones aceptadas; Message conserva el sistema y los permisos existentes. Interested no representa inscripción ni matrícula. El perfil ajeno no expone las pestañas privadas, incluso si se solicita una por URL.

Correcciones de P05:

- El editor profesional comprueba el error y la ausencia del perfil base antes de ofrecer el formulario. Un fallo de lectura no presenta campos vacíos que puedan sobrescribir datos existentes. Empresa y centro ya protegían sus lecturas en P03.
- La página pública profesional y sus metadatos distinguen una lectura fallida de un perfil inexistente. El fallo genera un error de carga; una lectura correcta sin fila conserva el tratamiento de perfil no encontrado.
- Los vacíos de Events/Courses explican por separado que no hay intereses registrados o elementos guardados, sin inventar actividad.

P05 no añade migraciones ni amplía permisos. Las configuraciones privadas de P02/P03 siguen desactivadas por defecto y `.env.local` no se modificó.

## Pruebas reproducibles

```sh
node scripts/test-v21-profile-integrated-pages.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-profile-integration.cjs
```

El primer script usa las páginas reales con identidad y lecturas controladas. El segundo ejecuta los tres endpoints de guardado, sus validadores/RPC y las consultas reales de actividad, Network, conexiones y feed sobre una misma base PostgreSQL temporal con PGlite. Reutiliza las migraciones de Perfil y actividad, incorporando las del feed necesarias para esa integración. No se añadió PGlite a las dependencias de la aplicación ni se aplicaron migraciones a Supabase.

| Comprobación | Resultado |
|---|---|
| Páginas y configuraciones | 120 casos: tres roles × propietario/conectado/otro/visitante × cinco pestañas × configuración desactivada/activada. Navegación y contenido privados solo propios; About editable solo propio; Message habilitado para conexión aceptada; competencias visibles según configuración. |
| Lecturas fallidas | Un error o ausencia del perfil base profesional bloquea el editor. Errores de detalle bloquean los editores de los tres roles. La página profesional no convierte un fallo de lectura en un falso perfil inexistente. |
| Guardado e integración SQL | Los tres endpoints guardan y recuperan nombre/About. Se mantienen los IDs y URLs de perfil/entidad, los elementos de actividad, sus estados y sus enlaces. El nombre de organización actualizado puede cambiar su subtítulo en la actividad. |
| Compatibilidad de competencias | Material personalizado con coma, posición antigua y certificación anterior conservados; certificación UT sigue independiente de competencia UT. El filtro existente TIG encuentra el profesional con Open to work. |
| Home y Network | Consultas reales devuelven enlaces correctos para los tres tipos de perfil. Network excluye al propietario autenticado; feed solo permite gestión del autor propio y no permite interacción al visitante. |
| Conexiones | Consulta real de estado para los tres tipos de destino: visitante, conexión aceptada y otro usuario. Se conserva el estado de autorización existente. |
| Regresión | Pruebas P02 de esquema/API y SQL, P03 de organización y P04 de consultas privadas/paginación/RLS correctas tras ampliar el adaptador de integración. |

El adaptador de pruebas traduce filtros a SQL parametrizado y PostgreSQL evalúa RLS. Algunas relaciones JSON de Supabase se construyen en el adaptador: estas pruebas no sustituyen PostgREST. La revisión real siguiente cubre esas lecturas para el profesional, con el despliegue de campos nuevos desactivado.

## Revisión de interfaz con datos aislados

Las rutas temporales reutilizaron los cuerpos y componentes reales de las páginas públicas, editores, Home y Network. El proxy ejecutó únicamente los guardados de Perfil autorizados contra PostgreSQL temporal y bloqueó el resto de escrituras. Ambas configuraciones nuevas estuvieron activadas solo en esos procesos de prueba.

- **48 vistas a 390/1440 px CSS**: 24 vistas About de tres roles × cuatro identidades × dos anchos, y 24 vistas propias de People/Jobs/Events/Courses. Controles de edición, situación, conexión y mensajes revisados; pestaña seleccionada correcta, sin errores de carga ni desbordamiento horizontal.
- **Tres guardados de formularios reales**, uno por rol, con About de dos líneas. La recarga recupera el texto y conserva las selecciones técnicas y de organización anteriores. Los guardados usan los endpoints, validadores y RPC reales sobre datos temporales.
- Recorridos de perfil → edición → guardado → perfil → recarga → Network → Home → perfil para los tres roles. En móvil se comprobó también My profile desde el menú y los accesos de gestión del centro.

No se enviaron mensajes, conexiones, candidaturas o intereses, ni se subieron archivos. Los datos de prueba no se incorporaron al entorno compartido.

## Revisión con sesión real: solo lectura

La compilación local se sirvió en modo de producción con las configuraciones P02/P03 desactivadas. Se reutilizó la sesión existente de **Demo User profesional** y sus datos reales de Supabase; no se desplegó esa compilación.

| Recorrido | Resultado |
|---|---|
| Home → perfil propio | Identidad y enlace propios correctos. Cinco pestañas disponibles. |
| People | Your connections y estado vacío, sin error. |
| Jobs | Applications y Saved jobs cargan cinco entradas en total; esta cifra no implica cinco ofertas distintas. |
| Events y Courses | Interested y Saved cargan sus estados vacíos, sin error. |
| Perfil ajeno con `tab=jobs` | About visible, sin pestañas privadas, candidaturas ni edición propia. |
| Edit About | Bio existente cargada; regreso al perfil público sin guardar. |
| Escritorio/móvil | Revisión a 1440/390 px CSS sin desbordamiento. Perfil → Network → Home → My profile mediante la navegación móvil. |

No se guardaron perfiles reales ni se modificó actividad compartida. Esta revisión confirma relaciones PostgREST y navegación para la sesión profesional existente; no confirma las columnas/RPC nuevos en Supabase, guardado remoto ni sesiones reales de empresa/centro.

## Comprobaciones finales y pendientes

Lint, compilación de producción, scripts de integración y revisión de diferencias correctos. Las rutas temporales se retiraron antes de la compilación final. Servidores detenidos, pestañas creadas cerradas y tamaño del navegador restaurado. Se preservó la pestaña previa del usuario. No hubo commit, despliegue ni modificación de `.env.local`.

Antes de activar en destino:

1. Aplicar y verificar las migraciones 0017/0018 conforme a los documentos P02/P03, manteniendo independientes sus configuraciones de servidor.
2. Comprobar sesiones reales de empresa y centro: relaciones PostgREST, contenidos creados/publicados/no publicados, actividad propia y privacidad entre cuentas.
3. Comprobar guardado/recarga reales de los tres roles con los campos nuevos activados. Conservar los IDs, valores antiguos y permisos; resolver entidades duplicadas antes de editar.
4. Validar transiciones de conexión/mensajes entre dos usuarios, Storage y teléfono físico. Continúan los pendientes reales de H08/P01 que no cubre esta lectura profesional.

El cierre local permite avanzar a Network. Los puntos anteriores siguen registrados como pendientes del entorno de destino.

## Evidencia visual

- [Demo User real: perfil propio en escritorio, solo lectura](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p05-demo-desktop-final.png).
- [Demo User real: perfil propio en móvil, solo lectura](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p05-demo-mobile-final.png).
- [Profesional temporal: About guardado y competencias activadas](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p05-professional-desktop.png).
- [Centro temporal: perfil después de guardar en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p05-provider-mobile.png).

En las capturas móviles completas, la barra fija puede aparecer a la altura del primer viewport; el recorrido se revisó también en pantalla.
