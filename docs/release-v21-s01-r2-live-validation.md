# Validación real del candidato v21 S01 r2 · 20/10/2026

Candidato: https://weldoo-q1j898jpe-jaumeescu-s-projects3.vercel.app
Estado: REVISIÓN PÚBLICA Y PROFESIONAL COMPLETADA CON LIMITACIONES; no promovido. No promovido; no certifica todos los roles ni acciones de escritura.

## Resultado público

- Fecha nueva visible: 20 octubre 2026, 16:19 Europe/Madrid.
- Network v21: 20 perfiles y paginación 12; filtros básicos/avanzados visibles. Filtro Company devuelve 11 empresas; apertura de Honeywell correcta.
- Events: siete eventos publicados, calendario octubre 2026 vacío coherente con fechas junio/julio; filtros visibles y cambio grid/calendario correcto.
- Jobs: 14 ofertas; búsqueda TIG devuelve cuatro; detalle conserva retorno con búsqueda. Visitante Apply abre Sign in to apply; no se envía candidatura y Save deshabilitado.
- Academy: seis cursos; detalle real con proveedor, fechas, temas y acceso/guardado que requiere sesión. No se abren enlaces externos de ejemplo ni se afirma matrícula real.
- Settings como visitante: redirige a sign-in con redirectTo=/settings.
- Sin errores de consola registrados en la pestaña revisada hasta este punto.

## Mediciones orientativas

Tiempo desde acción de navegador hasta estado visible, no Web Vitals ni prueba de carga; una muestra por acción, con caché/prefetch posibles. Incluye automatización. No extrapolar a sesiones autenticadas.

- Events: 0,824 s hasta heading visible.
- Academy, navegación completa: 0,421 s hasta heading visible.
- Jobs: 1,057 s hasta URL y heading visibles.

Se descartan intentos de medición que esperaban un selector incorrecto o una cabecera ya presente en el listado. No se usan tiempos de herramientas entre llamadas como tiempo de carga.

## Bloqueo de sesión detectado y ajuste autorizado

Login OAuth volvió al dominio antiguo; el candidato permanecía sin sesión. Supabase Site URL es https://weldoo.vercel.app, con siete retornos previos, sin entrada completa para candidato. Ruta local OAuth construye callback con origin del request. Documentación de Supabase exige coincidencia del retorno permitido, incluida selección de destino.

Usuario autorizó explícitamente añadir solo https://weldoo-q1j898jpe-jaumeescu-s-projects3.vercel.app/**. Guardado y verificado en UI: ocho URLs, siete previas preservadas; Site URL conserva producción. Pendiente nuevo login para comprobar corrección efectiva. No se modifican proveedores, credenciales ni RLS.

Evidencia: /Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/v21-r2-auth-redirect.png
Referencia: https://supabase.com/docs/guides/auth/redirect-urls

Pendientes: rendimiento con sesión; My Activity/Settings/People/Message; cuentas empresa y centro; comprobaciones de escrituras/Storage/realtime con datos autorizados. Flags de perfiles y mutuals siguen apagados por falta de confirmación 0017–0021. La autorización de pruebas no implica aceptación visual de S01/E14–E17 ni promoción.

## Punto de continuación

La pestaña 3 quedó en /auth/sign-in del candidato para que el usuario repita el acceso después del ajuste autorizado. Al último control seguía sin sesión. No se afirma que el login esté resuelto hasta comprobarlo. Las pruebas autenticadas y de empresa/centro quedan pendientes; no promover este candidato por los resultados públicos solos. No se crearon candidaturas, posts, intereses, guardados ni se enviaron mensajes.

## Revisión autenticada completada

Login OAuth confirmado en el candidato tras añadir el retorno; identidad profesional propia correcta. La sesión sobrevive a navegación y recarga.

| Acción | Segundos observados |
|---|---:|
| Network | 0,859 |
| Jobs | 0,789 |
| Academy primera muestra | 2,667 |
| Academy repetición | 1,683 |
| Academy recarga completa | 0,819 |
| Settings | 2,007 |
| My Activity | 0,766 |
| Events | 0,758 |
| Dashboard recarga posterior | 0,903 |

Misma metodología orientativa; sin medición LCP/INP/TTFB autenticada ni concurrencia. No garantiza tiempos máximos ni mejora porcentual respecto a la versión antigua.

My Activity: Posts, Comments, Reactions y Saved cargan sin error visible. Settings: Account muestra identidad y enlaces reales; Privacy navega y persiste en recarga, con Coming soon esperado. Sin accionar Reset/Delete. Perfil propio: People muestra dos conexiones y enlaces Message; Jobs cargó sin error; My Courses vacío coherente; My Events contiene un guardado existente y cero intereses. Detalle Events muestra datos y controles según sesión; no se pulsa interés/guardado. No se envían mensajes ni se abre conversación que pueda marcar lectura automáticamente.

Control por rol profesional: /company/jobs redirige a /dashboard sin exponer la gestión. Durante esta prueba Page.navigate agotó su espera de unos 21 segundos en la automatización; el estado siguiente mostró el dashboard correcto. La recarga posterior dio 0,903s. No se puede atribuir ese timeout al backend sin métrica de servidor; origen pendiente si se repite.

La revisión se limita a una cuenta profesional y visitante. No acredita gestión de empresa/centro, escrituras, Storage, mensajes/realtime entre dos usuarios, ni flags de perfiles/mutuals apagados. No equivale a aceptación humana de S01/E14–E17. No promoción de dominio autorizada ni ejecutada.

Registros CDN consultados: 100 entradas recientes, estados {200: 99, 307: 1}. Son una muestra con solicitudes/prefetch; no equivalen a 100 acciones humanas ni contienen duraciones de servidor.

Consulta runtime del mismo candidato/ventana: cero entradas error/fatal devueltas. No excluye errores silenciados en la aplicación o fuera de la ventana.

Estado vigente: login confirmado; validación pública y de lectura con profesional completada. Permanecen pendientes empresa/centro y acciones con escritura, Storage/realtime y comprobación de flags desactivados. Seguir usando el URL del candidato; weldoo.vercel.app conserva versión anterior hasta autorización de promoción.

## Empresa — Missing Pieces — 20/10/2026

Rol Company profile confirmado tras recarga; entidad propia e17fd1b1-da85-4c21-8eb5-ba68734252a9. Perfil About/Jobs/Events/Courses y enlaces de edición/importación/gestión correctos. Jobs separa Company jobs y Saved jobs; Events y Courses separan guardados/intereses personales. Settings muestra Account type Company y enlaces Manage offers / Review candidates.

Manage job postings carga formulario técnico y periodo de salario; recarga orientativa 0,548 s. La cuenta tiene cero ofertas y cero candidaturas: estados vacíos coherentes. No se guarda borrador ni se publica ni se cambia ninguna candidatura, por lo que esos ciclos y la paginación con registros NO quedan validados en destino.

Prueba de selección de oferta ajena (Siemens): /company/jobs?job=92000000-0000-4000-8000-000000000001 muestra «This job is unavailable or you do not have access to manage it» y no precarga datos ajenos en el editor. Control de rol: gestión del centro redirige a /dashboard; Page.navigate del navegador agotó espera durante redirección, pero estado final dashboard de empresa correcto (no se toma esa espera como duración de backend). Apply now de oferta pública abre «Professional profile required», sin formulario de candidatura ni envío.

Consola de pestaña de comprobaciones sin errores devueltos. Alcance: lectura y bloqueos visibles, no auditoría exhaustiva de API/RLS. Pendiente centro y casos de escritura con datos explícitamente de prueba. Producción no promovida; no modifica flags, políticas o datos.

## Centro — Welding Academy — 20/10/2026

Training provider confirmado tras recarga; entidad ac3137cb-3b4b-44f8-bb9d-41af25ee8701. Perfil, My Courses y My Events separan Created / Saved / Interested y enlazan creación/gestión/intereses con retorno al perfil. Cero cursos, eventos e intereses en la cuenta. Gestor Academy carga curso bajo identidad Welding Academy con campos de idioma/roles/tipo/fechas; recarga orientativa 2,039 s. Pantalla Interested users carga vacía sin error.

Create event abre formulario específico con organizador correcto y flags de audiencia, expectativas, agenda, ponentes, dirección, plataforma y portadas visibles. Cambio Virtual muestra plataforma/URL y oculta dirección; vuelta a In person y Cancel muestra confirmación de cambios sin guardar. Se descartan SOLO cambios locales no guardados; no se envía formulario, sube imagen ni crea registro.

Selección de curso ajeno 7c5cf4fb-8bc5-4649-b0f2-b6e8f872ad37: Item unavailable / does not belong to your centre. Acceso /company/jobs como centro: redirige a dashboard sin gestión de empresa. Settings reconoce Training provider, enlaza entidad propia y no ofrece Manage offers/Review candidates. Sin errores de consola devueltos en pestaña de comprobaciones.

Estado vigente de salida: lectura/navegación de visitante y tres roles comprobada, con límites de muestra. No certificar escritura/publicación/archivo, candidaturas reales, guardados/interés, Storage ni mensajería/realtime por estas pruebas. Empresa/centro vacíos no permiten probar con registros propios preexistentes. No promoción ni nuevas migraciones ni datos de prueba creados.

## Escrituras autorizadas — EN CURSO, limpieza pendiente

Usuario sí a una oferta, un curso y un evento de prueba, publicación temporal y archivo/cierre final. Curso 76ea72ab-aa60-460e-99da-59ef3adae1a8: [PRUEBA V21 20261020] Curso - no inscribirse. Draft guardado, detalle público404, publicación confirmada, detalle con Español y Welder persistidos. Evento aa71c0b0-18f1-4063-915c-157e60e98d2e: [PRUEBA V21 20261020] Evento - no inscribirse. Draft guardado con portada de prueba neutra 1200×630, publicación confirmada; detalle fecha18/11/2026UTC, virtual Other, meetingURLexample.com, expectativa y agenda/ponente ficticios persistidos. Portada /api/events/covers/...webp cargada naturalWidth>0. Selección/subida en llamada browser58,7s; no separar automáticamente picker/transferencia/automatización ni atribuir esa cifra a servidor. No se abren enlaces externos.

Ambos siguen PUBLICADOS para pruebas autorizadas de interacción y requieren archivo final. IDs/estados y siguientes pasos en ../.tmp/releases/2026-10-20-v21-s01-r2/live-test-records.json. Esperando cambio de cuenta a empresa para crear la oferta. No confundir publicación temporal de contenido de prueba con promoción del deployment: dominio público no promovido.

Oferta de prueba creada bajo Missing Pieces: 25e9ffa4-92cc-4d71-8430-efbd4bae7e28, [PRUEBA V21 20261020] Oferta TIG - no aplicar. Draft guardado y detalle404; publicación confirmada y detalle accesible con rolWelder, TIGWelderGTAW/procesoTIG y30.000–35.000EUR/year persistidos. Sin datos reales de candidatos. Estado publicado temporal, pendiente cierre final. Ahora los tres contenidos de prueba están PUBLICADOS; no repetir creación. Próximo paso cuenta profesional para candidatura/guardados/intereses, luego volver a empresa/centro para revisar recepción y cerrar/archivar. Evidencia v21-test-job-published.png.

## Recepción de candidatura y cierre de oferta completados

Missing Pieces: Review applications muestra candidatura de Jaume Esteban asociada exclusivamente a oferta25e9ffa4-92cc-4d71-8430-efbd4bae7e28. Submitted→Mark viewed→Viewed confirmado tras recarga. No se marca Contacted ni Reject. Cierre con confirmación de oferta de prueba completado; gestor muestra Closed/Reopen tras recarga y detalle público404. Oferta conservada cerrada con candidatura de prueba para trazabilidad; no borrado irreversible. Evidencias v21-test-application-viewed.png y v21-test-job-closed.png. Pendiente entrar como Welding Academy, revisar dos intereses y archivar curso/evento, aún publicados. Corrección responsive r3 preparada local, no desplegada. No promover r2.

## Intereses recibidos y archivo completados — 20/10/2026

Welding Academy confirmado como Training provider. Interested users muestra exactamente dos intereses de Jaume Esteban, uno del curso76ea72ab-aa60-460e-99da-59ef3adae1a8 y otro del eventoaa71c0b0-18f1-4063-915c-157e60e98d2e, con la nota explícita de prueba. Ambos archivados mediante confirmación; recarga verifica Archived y Publish. Curso público devuelve404; evento muestra Event not available sin contenido. Los tres registros de prueba quedan cerrados/archivados, sin eliminación irreversible; intereses y candidatura conservados para trazabilidad. Evidencias v21-centre-interests-received.png, v21-test-course-archived.png, v21-test-event-archived.png. Corrección responsive r3 sigue pendiente de despliegue y comprobación en candidato. Producción no promovida.
