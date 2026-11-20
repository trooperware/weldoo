# Weldoo V23 — Pendientes para revisión posterior

## Estat vigent — 30/10/2026, R7 a PRO

Aquest resum substitueix els estats històrics inferiors. Pla reconciliat: [V23 i Torch](../../output/planning/weldoo-torch-plan.html). Dedicacions: [diari d’execució](v23-execution-log.md).

- Comparació visual dels46components i passada dels tres perfils executades amb els límits dels informes. R7 desplegada: etiquetes School corregides.
- H05 vídeo persistent implementat i validat localment; migració0071, preflight i flag preparats. Sense activació/migració a PRO. [Detall i activació](task-v23-h05-video-persistence.md).
- LinkedIn, certificats i noves inscripcions continuen bloquejats.
- H09: menú, retorn de focus i confirmació de còpia comprovats; el registre històric de portapapers requereix prova independent de còpia/enganxat abans de tancar-lo. No es tracta el toast com a prova del contingut copiat.
- Pendents funcionals: email invitations H11, missatge abans d’acceptar N09, analítica P13, Events Company, sala real webinar/Weldoo, definicions Apple i Account complet, quatre apartats Settings Coming soon.
- Pendents de lliurament: commits/PRs per fases, inventari/còpia/proposta de neteja actualitzats; execució de neteja només després d’aprovar IDs concrets.
- P10 cursos completats ja té font de progrés real i està verificat; la candidatura nova i recepció Company també s’han verificat T50. Les antigues files que els deixaven sense implementar no representen l’estat actual.
- La matriu R6 no repeteix tots els formats, no executa eliminacions permanents ni nous missatges directes. Es conserven les proves R5 dels components que no han canviat; no es declara certificació universal.

### Històric anterior, conservat per traçabilitat


## Validación PRO actual — 27/10/2026

Revisión real del despliegue visible `Oct 26, 2026, 5:22 PM`, con Professional, Company y School. Informe y evidencias: `../../.tmp/pro-validation-2026-10-27/report.html`; matriz de 50 grupos: `checks.json`; 30 estados responsive (seis secciones × 375/600/768/1024/1440 px). Resultado: **35 correctos, 6 incidencias, 5 parciales, 4 pestañas Settings pendientes**. No equivale a aceptación completa ni a porcentaje de implementación. No se ha cambiado código ni desplegado durante esta revisión.

Incidencias confirmadas:
- **P2 Perfil:** Add experience + Save admite fila vacía y persiste tras recarga. Fila de prueba retirada.
- **P2 Marketplace:** Request Information usa vendedor Missing Pieces en «Manufacturer» aunque el producto WeldPro400i declara ArcForge Industries.
- **P3 Acceso:** entrar sin sesión en `/messages` redirige a login con `redirectTo=/dashboard`; al completar Google termina en Home y pierde el destino.
- **P2 UX/UI Network:** orden búsqueda/filtros distinto de V23 en móvil/intermedio; Advanced filter ocupa fila extra a375px. Pestaña Network desktop coincide en altura32px, fuente13.5px y fondo activo.
- **P2 UX/UI Academy:** búsqueda tras filtros en móvil y título/espaciado diferentes deV23; ratings sin fuente funcional validada.
- **P2 UX/UI Jobs:** a768px mantiene lista+detalle, mientrasV23 presenta lista de ancho completo.

Aclaraciones: la pantalla Received conserva solo Send message deshabilitado, conforme a la estructura del prototipo y pendiente N09. **Aceptar funciona desde el resumen Network**, verificado con conexión Professional–Missing Pieces y People. No clasificarlo como fallo global de conexiones. Marketplace tablet necesita alinear composición; filtro TIG devuelve Demo User pero Role & Skills público vacío impide contrastar los datos solo por UI.

Marketplace ahora validado en PRO: filtros técnicos combinados, imagen de prueba, guardar borrador, publicar, editar, volver a borrador, consulta y respuesta antes de aceptar conexión; terceros no acceden al borrador ni edición ajena. Quedan sin repetir PDFs, galería múltiple y eliminación definitiva. Los cuatro Settings, vídeo persistente, email invitation, inscripción nativa Events, creación Events Company, certificados y analítica real continúan pendientes. Ver límites exactos en el informe.

Datos de prueba conservados e identificados en informe: post/repost/comentario, compartición de evento, candidatura PipeWelder, mensajes, conexión aceptada, producto borrador `9a9f77b0-1fde-46d8-8f75-23e37fff545f`, oferta oculta `832a763c-20e5-40b0-bb32-45ddbdc2d916`, curso School publicado/completado `6be6f715-9f39-416e-b62c-9946a46fde44`. Perfiles, nota School, expectativa de evento y guardados temporales restaurados.

## Decisión pendiente — Herramientas de trabajo de agentes, 26/10/2026

El usuario pide recordar el estudio de https://github.com/ericrisco/rsc-harness y dejar su incorporación en espera. No instalar ni activar por este estudio. AR01 recomienda un piloto selectivo; no hay decisión de adopción. Conservar documentación V23 y registro de tiempos como fuentes únicas, y comprobar compatibilidad real con Codex antes de activar hooks.

Alternativas revisadas: configuración nativa de Codex con AGENTS.md y skills específicas (https://learn.chatgpt.com/docs/customization/overview), OpenSpec (https://github.com/Fission-AI/OpenSpec) y Spec Kit (https://github.com/github/spec-kit). Recomendación del estudio: empezar por reglas y validaciones específicas de Weldoo; OpenSpec es el primer candidato externo para requisitos por cambio. No se ha medido ahorro de créditos ni probado estas integraciones. La comparación documental no autoriza instalaciones.


## Revisión actual — Marketplace, 26/10/2026

Marketplace ya tiene desarrollo local: catálogo, categorías/subcategorías V23, búsqueda, filtros técnicos MIG/MAG, tarjetas/lista, adaptación responsive, detalle, galería, PDFs, Request Information en Messages y gestión Company (crear, borrador, publicar, editar, eliminar, My products). No incluye compra, carrito ni pagos porque no existen en este flujo V23.

**Activado en PRO el 26/10/2026:** migraciones 0069 y 0070 aplicadas tras backup restaurado (62 tablas, 477 filas). Flag `WELDOO_MARKETPLACE_V23_ENABLED=true`; despliegue `dpl_HLjHLE7XbcL7eFcdnTB8RzPbLMvn` promovido y dominio verificado. Catálogo abierto con sesión real en el navegador; todavía no hay productos. Protección privada y rechazo de publicación anónima comprobados. El usuario realizará la aceptación funcional: crear/publicar productos, archivos y contacto real. No se presenta esta comprobación básica como validación completa de Storage/entrega en PRO.

### Otros pendientes confirmados en el código actual

- **Settings:** Notifications, Privacy, Appearance y Subscription siguen mostrando `SettingsComingSoon`; Account es parcial.
- **Home/feed:** publicación persistente de vídeo (el compositor indica explícitamente que solo previsualiza); invitaciones por email desde Home (campo y envío deshabilitados).
- **Events:** inscripción/participación nativa pendiente; el enlace externo funciona cuando el evento tiene URL, pero sin ella Register/Join continúa deshabilitado. No confundir marcar interés con inscribirse.
- **Despliegue:** la apertura automática del mensaje más reciente (M01) y Marketplace están incluidos en el candidato publicado el 26/10/2026.

Las filas históricas siguientes NO deben interpretarse como el estado actual de migraciones ya activadas. Esta revisión no reabre como pendientes los perfiles, filtros o funciones que se cerraron en los registros posteriores.

### Activación de Marketplace

1. Comprobar un backup reciente restaurable y el esquema aplicado hasta 0068.
2. Aplicar `src/db/migrations/0069_marketplace_v23.sql` (productos, catálogo, permisos y buckets privados) y después `0070_marketplace_inquiries.sql` (contacto comercial privado y continuidad en Messages).
3. Confirmar ambos buckets privados, límite 10 MB, políticas de propietario y ausencia de lectura de borradores por terceros. Ninguna tabla o bucket debe hacerse público.
4. Desplegar el código con `WELDOO_MARKETPLACE_V23_ENABLED=true`. Mantener las flags ya existentes.
5. Company: crear un borrador con fotos/PDF/especificaciones, recargar, publicar, editar eliminando datos y comprobar su persistencia. Professional y School: catálogo, búsqueda, filtros combinados, descarga, galería y Request Information. Confirmar recepción/respuesta en Company sin crear una conexión.
6. Comprobar que un tercero no ve el borrador ni sus archivos, no puede editar el producto y no puede entrar en la conversación. Probar eliminación solo con un producto desechable de test.
7. Si se requiere desactivar temporalmente, volver la flag a false y conservar las migraciones/datos. No revertir destructivamente tablas; las conversaciones existentes se conservan. Las respuestas comerciales de la app requieren la flag activa.

Los filtros combinan OR dentro de cada grupo y AND entre grupos; leen las especificaciones correspondientes (Welding process, Welding current, Technology, Power supply/Input voltage, Material, Application y Duty cycle). No se inventan clasificaciones técnicas para productos que no las declaran. Otras subcategorías muestran el estado sin filtros de V23. En móvil las subcategorías permanecen accesibles dentro de la tira de categorías; se corrige la inaccesibilidad del prototipo cuando ocultaba esa lista.

Pruebas reproducibles: `scripts/test-v23-marketplace-model.cjs`, `scripts/test-v23-marketplace-api.cjs`, `scripts/test-v23-marketplace-sql.cjs`. Para SQL se necesita PGlite (misma dependencia temporal que las suites anteriores). Evidencias locales y fixture de revisión: `../.tmp/marketplace-v23-review/`. No hay rutas de prueba incluidas en el candidato final.

**Estado histórico de activación:** 0036–0047 aplicadas y once flags v23 activos. Las filas inferiores conservan el diagnóstico original; el párrafo final identifica las dependencias resueltas, sin dar por aceptadas las funciones.

El usuario ha autorizado continuar con la siguiente tarea cuando aparezca un problema, dejando aquí su motivo. Estos pendientes no cuentan como funcionalidad completada ni como aceptación del cliente.

| Tarea | Dependencia | Trabajo disponible | Pendiente para cerrar |
| --- | --- | --- | --- |
| V23 L04 | Aceptación externa de Google, LinkedIn y recuperación | Arranque real de ambos proveedores, PKCE, retornos, errores y recuperación con pruebas controladas | Completar el acceso con cuentas externas y, cuando corresponda, correo de recuperación/cambio de contraseña por su titular |
| V23 L05 | Apple no tiene acción en el prototipo y está deshabilitado en el proyecto | Auditoría de referencia y configuración pública; captura móvil | Definir su inclusión funcional y configurar el proveedor; no se añade un control inerte |
| V23 L06 | El prototipo no recoge el nombre obligatorio de Company/School; la persistencia de roles profesionales está desactivada | Auditadas tarjetas, navegación y diez roles; contrastados API y esquema real | Definir el origen del nombre de organización y verificar/habilitar la persistencia de roles sin inventar campos o datos |
| V23 L08 | Cierre integrado depende de L04 externa, L05 y L06 | 17 pruebas pasan; navegación, inventario de controles y rutas protegidas revisados | Resolver las dependencias para anunciar acceso y registro como pantalla completa |
| V23 B01 | El sexto destino del prototipo, Marketplace, no tiene ruta todavía | Cabecera de 64 px y cinco destinos revisados, icono Network e interlineado ajustados | Conectar Marketplace al implementar MK01; no se añade un enlace a una pantalla inexistente |
| V23 B04 | Acceso Marketplace pendiente de MK01 | Drawer depurado, datos reales y accesos/cierres disponibles verificados | Conectar Marketplace al existir el catálogo; no se deja un acceso a una ruta inexistente |
| V23 B06 | Marketplace pendiente y aceptación con sesiones reales Company/School | 30 pruebas integradas; componentes por tres roles y visitante; navegador con Professional | Conectar MK01 y completar aceptación con sesiones de los otros roles para cerrar la pantalla |
| V23 H02 | Activación de estado v23 pendiente | P07 incorpora Hiring profesional, selector y lectura coherente en Home; pruebas HTTP/SQL/UI aisladas pasan | Verificar/aplicar 0039 y habilitar WELDOO_PROFILE_STATUS_V23_ENABLED |
| V23 H05 | El modelo y almacenamiento actuales no admiten vídeo persistido | Comparados selección, validación, preview y publicación del prototipo con el código y las políticas actuales | Implementar y habilitar persistencia de vídeo, permisos, publicación, reproducción y referencias compartidas; el preview existente no satisface V23 |
| V23 H08 | Falta post_reposts en el esquema conectado; Repost queda desactivado mediante WELDOO_FEED_REPOSTS_V23_ENABLED | Modal, borrador ante error y seis pruebas locales de acciones/rutas verificadas | Habilitar/verificar migración 0036 y aceptar publicación y recarga de Repost en entorno de prueba |
| V23 H09 | El portapapeles pegó un enlace anterior del prototipo pese a la confirmación de éxito | Menú, foco, confirmación sin botón extra y página /posts/UUID verificados | Reproducir y resolver la copia real, distinguiendo integración del navegador y aplicación; no dar por válida solo la confirmación |
| V23 H11 | Invitación por email sin ruta/proveedor/contrato de entrega; prototipo solo la simula | Inventariados campo, Enter, validación y estados; diferenciada de solicitudes de Network | Definir e implementar correo y enlace de invitación, límites y prueba de entrega autorizada |
| V23 H16 | Cierre de Home depende de H02, H05, H08, H09 y H11 | 50 pruebas V23 y tres suites SQL pasan; revisión visual desktop/móvil realizada | Resolver dependencias y aceptar el circuito completo antes de comunicar Home como pantalla terminada |
| V23 P01 | El editor de cabecera exige Company/empleador actual, sin campo equivalente; acceso actual abre formulario completo | Eliminados accesos y metadatos extra; propia/ajena y 120 casos de páginas revisados | Implementar editor parcial exacto y persistencia de Company sin fabricar organización ni sobrescribir otros detalles |
| V23 P02 | Activación requiere migración 0037 y flag de guardado de fotografía | Modal, ruta validada, cinco pruebas HTTP y SQL atómico por tres roles pasan en local | Verificar/aplicar 0037 en destino y habilitar WELDOO_PROFILE_PHOTO_V23_ENABLED; aceptar subida/recarga sin modificar otros datos |
| V23 P03 | Activación de posición y retirada requiere migración 0038 y flag de portada | Modal, arrastre real, ruta, HTTP/SQL por tres roles y posición en Home probados | Verificar/aplicar 0038 y habilitar WELDOO_PROFILE_COVER_V23_ENABLED; aceptar guardado, recarga y retirada con portada existente |
| V23 P04 | About profesional comparte P01; organizaciones usan Edit organisation details de P06 | Texto multilínea y persistencia por tres roles probados; presentación ajustada | Cerrar P01 para Professional y P06 para Company/School, respetando los dos editores distintos |
| V23 P05 | Rollout apagado, chips/modales del perfil sin paridad completa y Products de Sales Person sin grupo persistido | Acoplamiento de casillas, grupos por rol, etiquetas/ASME y conservación probados; columnas existentes confirmadas por lectura HTTP 200 | Cerrar edición directa y Products, verificar contrato y habilitar rollout; no convertir Products en otro grupo inventado |
| V23 P06 | Editor About de organización aún genérico y campos v23 sin modelo; rollout apagado | Tipos de negocio exactos en About, controles múltiples y SQL de organización por rol pasan | Implementar modal específico y campos Sector School/Public URL/Company type/Founded/Tagline; verificar contrato y activar rollout |
| V23 P07 | Migración 0039 y rollout sin activar | Selector exacto por rol, guardado de estado aislado y Home coherente probados | Aplicar/verificar 0039 y activar WELDOO_PROFILE_STATUS_V23_ENABLED en destino; aceptar cambio/recarga |
| V23 P08 | Migración 0040 y rollout sin activar | Editor y lectura, HTTP/schema/SQL y navegador aislado probados | Aplicar/verificar 0040 y habilitar WELDOO_PROFILE_EXPERIENCE_V23_ENABLED; aceptar guardado y recarga |
| V23 P09 | Migración 0041 y rollout sin activar | Editor y lectura, HTTP/schema/SQL y navegador aislado probados | Aplicar/verificar 0041 y habilitar WELDOO_PROFILE_EDUCATION_V23_ENABLED; aceptar guardado y recarga |
| V23 P10 | Sin modelo de lecciones/progreso/finalización en Academy | Bloque y modal inspeccionados; diferenciados de cursos guardados e intereses | Implementar finalización real y lectura automática; no convertir interés en Completed |
| V23 P11 | Mutuals sin activar y acción del contador propio inconsistente en prototipo | Consulta real de contador propio, mutuals ajenos y Message deshabilitado implementados; permisos/SQL/UI probados | Activar/verificar mutuals y concretar contador propio (prototipo abre datos de PERSONS[0]); no copiar contactos ficticios |
| V23 P13 | No existe fuente de vistas de perfil/publicación ni apariciones en búsqueda | Bloques propios y completitud con datos reales; contador Connections y retirada de estadísticas extra implementados | Definir/persistir eventos y agregación de las otras tres métricas; no mostrar cifras demo |
| V23 P16 | Cierre integrado depende de P01–P11 y P13 según sus pendientes | 86 comprobaciones V23 y prueba adicional de migraciones conjuntas; SQL, roles, privacidad y navegador pasan | Resolver editores/modelos y activaciones registrados antes de anunciar Perfil/About como pantalla completa |
| V23 AC04 | Migración 0042 y lectura de símbolos sin activar | Cuatro símbolos exactos, default histórico, lectura por actor, Unlike/Like y SQL por tres roles probados | Verificar/aplicar 0042 y habilitar WELDOO_ACTIVITY_REACTIONS_V23_ENABLED; sin añadir picker |
| V23 AC05 | Inconsistencia de Save en Home y objeto incompatible en Saved del prototipo | Lectura privada y APIs probadas en tres roles; prueba visual real y aislada | Concretar el acceso Save sin inventar acciones ni reglas de sesión |
| V23 AC08 | Cierre depende de AC04 y AC05 | 103 comprobaciones, compilación, roles y revisión visual correctos | Resolver activación de reacciones y referencia Save |
| V23 N01 | Empleador profesional sin campo y estados pendientes de activar | Tarjetas V23 sin metadatos/acciones extra | Completar P01 y activar estados |
| V23 N03/N04 | Rollouts apagados y competencias Company/School sin modelo | Filtrado profesional y Business por organización probados; exclusión Role/Business | Activar campos y completar competencias de organización para resultados All y combinación con Business |
| V23 N06 | Rollout de contactos comunes sin activar | SQL de identidad/privacidad y UI con carga progresiva probados | Verificar 0019/0021 y activar WELDOO_NETWORK_MUTUALS_V21_ENABLED |
| V23 N08 | Cierre depende de N01/N03/N04/N06 | Compilación, SQL por roles y directori real de 21 perfiles probados | Resolver campos pendientes y activar lecturas antes de anunciar la pantalla completa |
| V23 N09 | Send message en Received antes de aceptar contradice el permiso actual de conexión aceptada; el prototipo solo lo simula | Resumen/listas/carga privada y modal de referencia inventariados | Definir e implementar el envío ligado a una invitación pendiente, sin aceptar automáticamente ni abrir mensajería a desconocidos; control deshabilitado, función no completada |
| V23 N11 | Cierre depende del envío de N09 y activación N06 | 112 comprobaciones, compilación y revisión real/móvil correctas | Resolver Send message pendiente y activar contactos comunes antes de anunciar Invitations completa |
| V23 E02 | Discovery sin activar | Type/cerca compatibles y filtros completos probados en SQL/UI aislada | Verificar/aplicar 0022 y activar WELDOO_EVENTS_DISCOVERY_V21_ENABLED; no se ha cambiado la configuración |
| V23 E03 | Discovery apagado; Google/Outlook del prototipo solo abren su web, sin suscripción | Calendario y exportación ICS completa probados; no se promete sincronización con enlaces | Activar calendario y concretar/implementar actualización automática externa sin evadir el acceso privado |
| V23 E05 | Depende de E02/E03 | Revisión integrada, carga automática y recuperación verificadas | Completar activación discovery y sincronización automática antes de comunicar entrega completa |
| V23 E06 | Programa v23, foto de ponentes, datos de inscritos y flags sin activar | Detalle ajustado sin secciones extra ni datos ficticios | E15/E16 implementadas en local: activar programa/fotos y completar fuente real de registrados/plazas |
| V23 E07 | Solo existe interés, no inscripción equivalente a _attendingEvents | Save funciona; Register now/Join event desactivado sin falso Registered | Implementar inscripción real, Attending, permisos y recuentos antes de habilitar |
| V23 E09 | Migración 0043/flag sin activar | Modal, publicación atómica, tarjeta Home/Activity y privacidad probados en local | Revisar/aplicar 0043, preflight y activar el flag antes de habilitar Share in feed |
| V23 E12 | Dependencias E06/E07/E09 | Detalle, guardado, copia, contactos y retorno contextual verificados | Activar programa/fotos implementados en E15/E16 y completar inscritos/inscripción antes de comunicar el hito completo |
| V23 E13 | Solo School; sala Weldoo ausente; Other y restricciones SQL no equivalentes; ciclo de borrador incompleto | Formulario presencial/virtual ajustado, publicación única con reintento probada, sin controles extra | Resolver organizador/roles, sala, idioma Other, validaciones y borrador→edición→publicación; activar campos requeridos |
| V23 E14 | 0024/0025 y flags sin activar; E13 pendiente | Portada/público/expectativas/temas y privacidad verificados en local | Activar tras comprobar preflight y resolver las dependencias de creación |
| V23 E15 | Migración 0044 y programa sin activar | Horas, descripción, lectura/edición y compatibilidad probadas | Aplicar/verificar 0044 y activar agenda y programa |
| V23 E16 | Migración 0045/flag sin activar y selector nativo sin verificación visual | Rutas reales, PostgreSQL/RLS y edición de datos pasan | Activar fotos y verificar selección/sustitución en navegador de destino |
| V23 E17/E18 | Dependencias E13–E16 | Modal propietario, conservación, error/reintento y revisión integrada pasan | Resolver permisos, sala, Other, borrador mínimo y activaciones antes de dar el hito por entregado |
| V23 E19 | Attending sin fuente de inscripciones y creación Company pendiente | Created/Saved por rol y presentación sin cifras ficticias verificados | Implementar inscripciones reales y permisos de creación Company |
| V23 E20 | Migración 0046 y flag sin activar | Ocultar/mostrar, conservación del estado, edición oculta y eliminación autorizada pasan en local | Verificar/aplicar 0046 y activar visibilidad; aceptar recorrido en destino |
| V23 E21 | Dependencias funcionales y activaciones de Events pendientes | Migraciones conjuntas, permisos, regresión integrada y tipos pasan; compilación E20 correcta | Pausa solicitada antes de Jobs para preparar despliegue; no comunicar Events como entrega completa |

Actualización de producción del 24/10/2026: aplicadas 0036–0047 y activadas las once funcionalidades v23 con copia restaurada y verificada. Las dependencias de migración/activación de H02, H08, P02/P03/P07/P08/P09, AC04, E09/E15/E16/E20 quedan resueltas; permanece la aceptación funcional con sesiones reales y los demás pendientes. Los diez rollouts v21 de Events, Jobs y Academy ya estaban activos. El usuario autoriza retomar Jobs y las tareas siguientes al terminar este despliegue. Detalle: `v23-production-activation-2026-10-24.json`.


### Actualització T54 ·30/10/2026

H05: Candidat R8 preparat; migració0071 i 34 comprovacions Storage real correctes en Supabase local aïllat. Pendent revisió i activació cloud/PRO autoritzada. Evidències: output/planning/feed-video-real-storage/informe.html. PRO continuaR7; LinkedIn,certificats i noves inscripcions bloquejats. Dedicació T54:16 min 41 s.
