> Validada expresamente por el usuario el18-10-2026 al autorizar A04. El resto conserva la evidencia de A03.

# A03 — Detalle y acciones de Academy

Implementada y revisada en local el18-10-2026. A02 validada expresamente por el usuario; A03 pendiente de aceptación. No iniciar A04 ni reactivar automatización.

## Referencias y resultado

Prototipo HTML v21 `buildInpersonCourse`, `buildWebinarWaiting`, navegación `handleViewCourse` y changelog DOCX contrastados como referencias. Presencial/workshop: hero3:1 y panel320; webinar: gradiente propio, padding52/48/44, título28.6, metadatos de horario/duración y panel340. Ambos pasan a una columna hasta860px. Títulos y campos largos envuelven, acciones44/48px. Iconos y jerarquía visual comunes; centro enlazado con imagen/fallback real.

Solo información persistida: descripción, contenido/agenda, fechas UTC, duración, ubicación, nivel, precio, capacidad, temas/procesos y metadatos cursoA02. Sin precio supone Price TBC, sin agenda informa de ausencia. Se muestra capacidad declarada, sin inventar inscritos o plazas libres. El centro figura como Training provider, sin convertirlo en instructor concreto.

Se elimina del detalle anterior el reproductor simulado con capítulos/lecciones/progreso y botones inertes Mark as complete/Next lesson, los avatares/inscritos ficticios y el cálculo68% de ocupación. Las ampliaciones de aprendizaje, matrícula, certificados, emisión en directo y calendario de cursos siguen separadas según plan. Online training abre ahora su detalle público real, sin prometer acceso a lecciones inexistentes. Webinar usa Upcoming solo si fecha futura y Session ended solo si hay final pasado; nunca deduce una sesión en directo.

## Acciones y navegación

- Guardado e interés reales mediante APIs existentes, para profesional/empresa/centro activos y con onboarding; viewerId en cabecera impide aplicar una acción con sesión cambiada. Claves por curso/visor, estado tras recarga y retirada de interés con modal Weldoo. Guardar e interesarse no confirma inscripción, plaza ni pago.
- Registro externo, enlace online y grabación solo si existe URLhttp(s) válida sin credenciales. `noopener noreferrer`; no visita automática ni integración de sala. Registro externo no oculta el interés en Weldoo.
- Share course ofrece URLcanónica sin filtros ni contexto personal; reutiliza diálogo de copia. Se verificó URL, sin afirmar prueba de pegado en sistema externo.
- Visitante ve accesos de identificación con retorno al mismo detalle y catálogo; onboarding incompleto y roles no elegibles tienen estado apropiado. Enlace de gestión al item exacto solo para el centro propietario. Retornos del gestor/perfil se reservan para A04/A05.
- Catálogo transmite returnTo con todos los filtros y página. Back to Academy y Retry conservan el contexto normalizado. Solo se permite `/academy` y criterios conocidos, únicos y válidos; externos, hashes, duplicados o selección inválida vuelven a la base. Compartir no incluye returnTo.
- UUID inválido, inexistente o borrador produce404; enlaces antiguos sector_event redirigen a su detalleEvents antes de leer acciones personales de Academy.
- Fallo del detalle muestra recuperación Try again/Back; metadatos tienen fallback. Fallos de guardado/interés se leen independientemente y muestran estado desconocido+Reload actions, conservando las demás acciones. Nunca se transforma error en falso.

## Datos y límites

No hay migración nueva en A03 ni modificaciones de API/RLS. Consulta común admite opción courseMetadata y solo selecciona columnas0034 cuando está activo el flagA02; flagapagado conserva funcionamiento con esquema anterior. CachéReact por solicitud compartida con metadatos; estados personales separados por visor. Sin .env.local, deploy, commit/push, migraciones remotas o datos compartidos. Árbol previo conservado. Automatización comprobada PAUSED.

## Pruebas y evidencia

`test-v21-academy-detail-actions-sql.cjs`: APIs reales y PostgreSQL/RLS temporal; guardados/intereses concurrentes/idempotentes, lectura persistida y retirada para los tres roles; denegaciones visitante/inactivo/cambio de sesión/borrador, nota larga y propiedad ajena. Render real de todos los tipos, campos explícitos y sin datos fabricados, URLs seguras y retorno con todos los criterios/página2, errores parciales y del detalle,404/redirecciónEvents, fechas UTC en tres zonas y final de día exclusivo.

Regresiones A02discovery y Eventsdetail/actions correctas, incluida composiciónAcademy con flagapagado/base sin0034. Lint, TypeScript y buildwebpack56rutas correctos. Fuentes modificadas de la copia coinciden con main salvo adaptadores explícitos de revisión que ya existían.

Navegador con RAM ficticia: presencial→Save→recargaSaved; interés con nota→recargaInterested→retirada confirmada→Express interest. Back conserva type+language. También catálogowebinar/cerca/página2→detalle26→Back conserva página2/6. Share muestra URLcanónica. Webinar muestra horario10:00–11:30UTC, panel340, links online/grabación reales de muestra; sin precio PriceTBC. Visitante ve sign-in con redirectTo/contexto correcto. Fallo saved_read no oculta interés/detalle y ofrece Reload actions; restauradoPublished y visorSchool.

Móvil320: scrollWidth320 y columnaúnica286px; hero/título sin recorte. Escritorio1280: panel320presencial/340webinar. Capturas `weldoo-v21-a03-desktop.jpg`, `weldoo-v21-a03-webinar.jpg`, `weldoo-v21-a03-mobile-320.jpg` en la carpeta habitual de visualizaciones. En captura completa móvil, la navegación fija puede aparecer a media imagen por el método de captura; no representa una barra en medio del documento.

## Revisión local y siguiente tarea

[Academy A03](http://127.0.0.1:3191/academy) · [Presencial de muestra](http://127.0.0.1:3191/academy/aa010000-0000-4000-8000-000000000003?returnTo=%2Facademy%3Flanguage%3Des%26type%3Din_person_course) · [Webinar de muestra](http://127.0.0.1:3191/academy/aa010000-0000-4000-8000-000000000002)

Copia `/private/tmp/weldoo-a03-review`, frontend3191 session56911, backendRAM3190 session47887. Preparadores `/private/tmp/weldoo-a03-{prepare-review,db-server}.cjs`. Mismos flags de A02, no env copiado. PresencialAA010…003 con contenido, capacidad24, €125, rolesWelder/Inspector e idiomaSpanish; webinarAA010…002 con enlacesficticios seguros. School tiene el presencial guardado y el interés retirado tras pruebas. Cookies de muestras comuneslocalhost; no reiniciar revisiones anteriores A02/Jobs.

Archivo `../.tmp/reviews/2026-10-18-v21-a03` con antes/después, checks y evidencia sin secretos. Siguiente propuesta: **A04 — Gestión de Academy**, sin iniciar, esperar validación/autorización humana. Courses personal e integración final siguen después.
