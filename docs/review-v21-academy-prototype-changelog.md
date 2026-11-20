# Academy y Courses — revisión integrada contra v21

18-10-2026, A06. Referencias: `prototype/weldoov21/weldoo-v21.html` (`buildAcademy`, `buildMyCourses`, `buildCreateCourseForm`, `buildInpersonCourse`, `buildWebinarWaiting`, editor y certificados) y `weldoo-v21-changelog.docx` (Courses/anchura, eliminación de My Courses del menú, Academy/enrollment). Se leen como referencias de producto. A01–A05 validadas por el usuario; A06 revisada localmente, pendiente de aceptación.

## Matriz de cobertura

| Área | Resultado local | Diferencia pendiente frente al prototipo |
|---|---|---|
| Catálogo | Lateral225px,3columnas desde961/2hasta960, tarjetas16:9, tipos/niveles/duración, publicado y sin Events | Portadas reales, valoración y contadores de inscritos no modelados; no se simulan |
| Descubrimiento | Type/Date/Level/Role/Language/Search; selección/chips/URL/recarga; totalSQL y12por página; UTC | Requiere0034 y activarflag en destino autorizado |
| Detalle online/presencial/workshop | Descripción/contenido real, audiencia/idioma, centro, precio/capacidad/UTC, enlaces seguros | Reproductor, capítulos, lecciones e instructor individual necesitan modelo propio |
| Webinar | Detalle/horario real, estado Upcoming/Session ended cuando las fechas lo permiten; registro/enlace/grabación externos | Sala integrada, acceso protegido, asistentes y estados de sesión en directo no implementados |
| Save/Interested | Persistencia propia, retirada, confirmación, sesión/rol/onboarding, error/reintento; estados independientes | Interés no confirma matrícula, plaza, pago ni asistencia |
| Gestión | Centro propietario; crear/editar/draft/publicar/archivar/restaurar; solicitud idempotente recuperable;20+1/intereses20+1 | Portada, dirección de curso estructurada, instructor y editor de contenido avanzado separados. Empresa mantiene permiso personal, conforme al acuerdo previo |
| Courses privado | Created en centro; Saved/Interested personales en3roles; filas/miniaturas,20+1/totales, acciones y retornos | Enrolled/In progress/Completed dependen de matrícula/progreso persistidos |
| Navegación | Academy activo en gestión; catálogo↔detalle y Courses↔detalle/gestor/intereses conservan contexto validado; menú sin My Courses | My Activity ampliado/Settings son otra área, no parte de A06 |
| Publicación/retirada | Draft/Archived dejan de ser públicos; se conserva actividad para restauración; perfil ajeno no accede a actividad privada | Controles Hide/Delete del prototipo se resuelven mediante Draft/Archive del gestor; sin borrado permanente nuevo |

## Correcciones de A06

1. La presencia de un enlace online auxiliar ya no transforma un curso presencial/workshop en Online: tipo explícito y ubicación física prevalecen en tarjeta y detalle; el enlace sigue disponible como enlace del proveedor.
2. El botón Create course del catálogo requiere también cuenta activa, en coherencia con las guardas servidor existentes.
3. Un elemento de gestión inválido o ajeno ofrece recuperación a la misma sección/página y retorno del perfil/catálogo, sin conservar la selección inválida.

Añadida comprobaciónSQL de solo lectura `src/db/checks/0034_academy_discovery_preflight.sql`: columnas/restricciones, índices, RLS, SECURITY INVOKER y permisos de ejecución de la RPC. Probada antes/después de0034 exclusivamente en base temporal. Documentada secuencia/rollback porflag en `src/db/README.md`; no se aplica ni activa nada remoto.

## Recorridos verificados

Nuevo test `scripts/test-v21-academy-integrated-sql.cjs` ejecuta APIs reales y SQL/RLS temporal sobre el mismo curso: crearDraft → publicar → catálogo con tipo/rol/idioma/fecha/búsqueda → tarjeta y detalle presencial con enlace auxiliar → guardado/interés profesional y empresa → intereses del centro → Draft y desaparición pública/privada para otros → republicación con actividad retenida. Comprueba además permiso visual de creación y recuperación de selección inválida con contexto.

Pasan los cinco grupos A01–A05 (compatibilidadflagapagado, catálogo>100, filtros/UTC/RLS, acciones/detalle, gestión/idempotencia, perfil/retornos) y las regresiones de detalle/acciones de Events y pestañas de perfil. Lint/build56páginas correctos; diferencias de fuentes sin errores de espacios. El adaptador temporal prueba SQL/RLS y render, no acredita transporte/proyección PostgREST remoto ni carga de producción.

Navegador: catálogo132; búsquedaAdvancedweldingpractice devuelve1presencial conGirona y enlace auxiliar en detalle; regreso mantiene búsqueda.320px:2columnas148px, Date sin desbordamiento;961px:3columnas ysin desbordamiento. Visitante lee detalle y Signin conserva curso/filtro; no puede guardar sin sesión. Revisiones anteriores A01–A05 se preservan en sus puertos.

## Pendientes ordenados para decidir después de validar A06

1. Portadas y ficha ampliada de cursos: almacenamiento/validación de portada, instructor explícito, dirección y datos de presentación que falten. Entregas independientes si se busca mayor coincidencia visual.
2. Matrícula y acceso al contenido: estados, reglas de alta/baja y permisos; definir si habrá proveedor externo o matrícula propia y si incluye pagos.
3. Editor con capítulos/lecciones/bloques y reproductor. Requiere lo anterior para proteger contenido.
4. Progreso, finalización y quizzes persistidos.
5. Certificados verificables con reglas de emisión y revocación.
6. Webinar integrado: proveedor/sala/acceso/asistencia/grabaciones reales.
7. Valoraciones y estadísticas reales solo cuando existan matrícula/participación y reglas contra abuso.

Estas ampliaciones no bloquean la validación del catálogo y los flujos reales entregados; tampoco están implementadas por completar A06. No se asigna aceptación humana ni se inicia otra tarea automáticamente.

Antes de un futuro deploy: autorización y revisión de la secuencia real de migraciones (0023para gestión,0034descubrimiento,0035índices y dependencias históricas); preflights en destino, caché/esquemaPostgREST, recorridos con sesiones reales y planes de consulta con volumen representativo. FlagAcademy por defectoapagado; `.env.local` intacto. A06 no certifica ni ejecuta ese despliegue.
