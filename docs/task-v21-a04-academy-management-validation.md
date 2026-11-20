> A04 validada por el usuario el18-10-2026 al autorizar A05. El estado inicial inferior es histórico.

# A04 — Gestión de Academy

Implementada/revisada en local el18-10-2026, pendiente de validación. A03 aceptada expresamente. No empezar A05 ni reactivar continuación automática.

## Alcance contrastado

ReferenciaHTML `openCreateCourse/buildCreateCourseForm`, tarjetas de tipo y audiencia; creación/gestión y Courses en changelogDOCX, como referencias y no instrucciones. Se mantienen los permisos acordados: centro activo con onboarding y entidad propia. Creación de cursos online/webinar/presencial/workshop mediante tarjetas de tipo; metadatos soportados de nivel, idioma, audiencia, descripción, contenido/agenda, fechasUTC, ubicación, duración, capacidad, precio y enlaces. Nueva creación por defecto online como v21. CreaciónEvents conserva su formulario específico y edición existente; el editor de curso no ofrece convertirlo accidentalmente en sector_event.

No se amplía el modelo a portadas de cursos, instructor individual, dirección estructurada de curso, capítulos/lecciones, quizzes, progreso, certificados, matrícula, pagos o salas automáticas; siguen como ampliaciones separadas del plan. El texto de contenido existente es agenda real, no lecciones de un reproductor.

## Cambios

Gestor Courses/Events/Allitems con20+1 filas por página, orden created_at/ID estable y lectura SQL filtrada por propietario/tipo. Selección, página, sección y retorno en URL; item exacto propio se consulta separadamente si no está en la página. Cambiar página conserva selección; recarga abre el mismo editor. Vacío fuera de rango ofrece primera página; error de lectura tiene Retry con contexto, elemento ajeno/no disponible no abre formulario vacío. Cabecera/navegación Academy activa también en gestión/intereses.

Crear/editar, guardar borrador, publicar, mover a borrador, archivar y restaurar conservan identidad del centro/creador, fechas de publicación y metadatos. Modales Weldoo para retirar del público; validación servidor y expectedStatus impiden operar sobre estado obsoleto. Los guardados/intereses previos se conservan al retirar publicación. Publicación valida también los roles/idioma opcionales A02.

`X-Weldoo-Academy-Request` opcional para compatibilidad antigua, obligatorio en el flujoUI nuevo por construcción: UUID estable y recibo de la fila creada. Doble envío o respuesta perdida no crea otra fila ni sobrescribe lo ya guardado. Se guarda el intento en URLrequest; recargar encuentra recibo propio y abre el editor exacto. No se convierte en permiso sobre otro centro. UUID inválido, uso con IDdeedición, colisión ajena o sesión cambiada se rechazan. Errores mantienen campos y permiten reintentar; no hay botón de nueva creación activo mientras ya se prepara un curso nuevo. APIlegacy sin cabecera sigue funcionando.

Catálogo→Createcourse y detalle→Manage this course llevan filtros/página de Academy al gestor. Back/ViewAcademy/Viewpublicpage conservan el catálogo normalizado por A03. El gestor conserva retornosEvents/perfil ya soportados, sin ampliar acceso privado. Reviewinterests sigue con enlace al gestor general.

Intereses recibidos:20+1 por página/orden estable, UTC, perfiles y notas reales, error recuperable y rol activo comprobado. Publicados enlazan a Academy o Events según tipo; elementos retirados enlazan al editor propio. Recuento indica filas mostradas, sin presentarse como total global ni inscritos. Ausencia de perfil muestra fallback; no se inventan relaciones entidad/perfil.

## Datos y comprobaciones

Migración0035 añade dos índices de orden para gestión de centro e intereses por curso; sin columnas, cambios de datos o permisos. Preflight local preparado. Aplicada solo a bases temporales de pruebas y revisión. No cambia .env.local ni flags; usa0034/flagA02 para idioma/audiencia. Ningún deploy, commit/push, migración remota o dato compartido; árbol previo preservado. Automatización comprobada PAUSED.

- `test-v21-academy-management-sql.cjs`: API/SQL/RLS reales; create/edit/publicar/archivar/restaurar, metadatos preservados, timestamps, concurrencia/reintento tras commit con respuesta perdida, recibo recuperable en página, rechazo de UUID/sesión/roles/organizador/elemento ajeno y URL/fecha inválida.45 cursos para páginas disjuntas20+1,20+1intereses con perfil/nota, selección propia fuera de página y URLs/contexto, ediciónEvents y errores de páginas.
- Regresiones `test-v21-event-management-sql.cjs`, `test-v21-event-creation-sql.cjs` y `test-v21-academy-detail-actions-sql.cjs` correctas, incluyendo esquema antiguo/flagapagado. Adaptador temporal amplía embedding de perfil de interés con SQL/RLS real y campos públicos; no se afirma verificación del transportePostgREST remoto ni planes de carga a escala.
- Lint, TypeScript y buildwebpack56rutas correctos; fuentes modificadas main/revisión coinciden salvo adaptadores de revisión declarados.
- UI: workshopespañol/Welder `A04 · Taller de soldadura local`; primera respuesta perdida tras commit, error mantiene campos, Retry devuelve el mismoID40dab8b6-d153-46fd-b2de-9008ac134ba9. Borrador→publicado→archivado con modal→restaurado. URLrequest recupera editor y página2 conserva curso seleccionado; público conserva filtrosAcademy. Solo RAM ficticia.
- Intereses página2 muestra20 filas reales de CompanyAccount/notas existentes. Gestión e intereses a320px: scrollWidth320 y sin desbordamientos; tarjetas de tipo2columnas. Navegación Academy aria-currentpage. VisorSchool/estadoPublished restaurados.

## Revisión

[Gestor A04](http://127.0.0.1:3193/training-provider/academy?scope=courses) · [Curso de prueba](http://127.0.0.1:3193/training-provider/academy?scope=courses&item=40dab8b6-d153-46fd-b2de-9008ac134ba9&returnTo=%2Facademy%3Flanguage%3Des%26type%3Din_person_course)

Copia `/private/tmp/weldoo-a04-review`; frontend3193 session53163 y backendRAM3192 session30936. Preparadores `/private/tmp/weldoo-a04-{prepare-review,db-server}.cjs`; flags igualesA03, sin env copiado. Curso de prueba queda publicado, sin fecha ni precio declarados; la revisión es desechable. Cookies de muestras comuneslocalhost; revisiones anteriores conservadas.

Capturas `weldoo-v21-a04-desktop.jpg`, `weldoo-v21-a04-mobile-320.jpg`, `weldoo-v21-a04-interests-mobile.jpg` y `weldoo-v21-a04-mobile-editor.jpg` en visualizaciones habituales. Archivo `../.tmp/reviews/2026-10-18-v21-a04` con antes/después/checks/evidencia, sin secretos. A05 — Courses personal y perfil queda sin iniciar hasta validación/autorización.
