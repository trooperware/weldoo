# Weldoo v21 — registro de entregas y tiempos

Jobs J01–J09, A01–A06 y M01 validados por el usuario el18-10-2026. S01 implementada/revisada en local; pendiente de validación. S02 no iniciada; una tarea por vez y automatización pausada.

Tiempos de trabajo medidos por segmentos, incluyendo pruebas y documentación, excluyendo inactividad entre ejecuciones. No se inventan tiempos de E14 ni de entregas anteriores sin medición.

| Código | Tarea | Tiempo | Estado |
|---|---|---:|---|
| E15 | Compartir Events y copiar enlace | 1 min 37 s | Implementada/revisada en local; validación pendiente |
| E16 | Exportación de Events al calendario | 22 min 44 s | Implementada/revisada en local; validación pendiente |
| E17 | Revisión integrada de Events y pendientes | 0 min 47 s | Implementada/revisada en local; validación pendiente |
| J01 | Composición, tarjetas y navegación de Jobs | 1 min 53 s | Validada por el usuario |
| J02 | Filtros, búsqueda y paginación de Jobs | 4 min 47 s | Validada por el usuario |
| J03 | Detalle, compartir y retorno de Jobs | 2 min 00 s | Validada por el usuario |
| J04 | Gestión de Jobs y permisos de candidatura | 12 min 30 s | Validada por el usuario |
| J05 | Requisitos técnicos y continuidad de Jobs | 3 min 48 s | Validada por el usuario |
| J06 | Paginación del gestor y candidaturas de Jobs | 4 min 07 s | Validada por el usuario |
| J07 | Campos y filtros técnicos de Jobs | 9 min 08 s | Validada por el usuario |
| J08 | Período salarial y filtro de Salary | 5 min 16 s | Validada por el usuario |
| J09 | Revisión integrada de Jobs y pendientes | 9 min 01 s | Validada por el usuario |
| A01 | Composición y catálogo de Academy | 6 min 37 s | Validada por el usuario |
| A02 | Filtros, búsqueda y paginación de Academy | 8 min 00 s | Validada por el usuario |
| A03 | Detalle y acciones de Academy | 6 min 12 s | Validada por el usuario |
| A04 | Gestión de Academy | 9 min 09 s | Validada por el usuario |
| A05 | Courses personal y perfil | 6 min 06 s | Validada por el usuario |
| A06 | Revisión integrada de Academy y pendientes | 4 min 47 s | Validada por el usuario |
| M01 | Ajuste visual y revisión integrada de My Activity | 5 min 38 s | Validada por el usuario |
| S01 | Composición y navegación de Settings | 6 min 10 s | Implementada/revisada en local; validación pendiente |

Total medido: **130 min 17 s**. Incluye21min48s de espera de herramienta en E16. A01 suma75s de lectura preliminar y322s de esta entrega; no cuenta la pausa entre ambos segmentos.

A01: lint/build, pruebas SQL/RLS de catálogo y regresiónEvents correctos. Cuadrícula3/2 y móvil320sin desbordamientos; Typepersistente y errores/vacío comprobados. Sin migración, deploy, commit, push ni datos compartidos.

[Academy A01](http://127.0.0.1:3187/academy) · [Revisión A01](task-v21-a01-academy-catalog-validation.md) · [Jobs validado](http://127.0.0.1:3185/jobs)

Siguiente bloque por decidir tras validar A06: My Activity/Settings o ampliaciones separadas de Academy; Settings/Home siguen pendientes. Las ampliaciones de aprendizaje, matrícula, certificados, pagos y salas requieren sus flujos y decisiones reales.

A02: filtrosURL/recarga y totalSQL/páginas12 más allá de100; roles/idioma de cursos explícitos. Migración0034/flagdefaultoff solo en bases temporales. Pruebas SQL/API, compatibilidadA01, regresiónEvents, lint/build y UI móvil320/escritorio correctos. [Academy A02](http://127.0.0.1:3189/academy) · [Revisión A02](task-v21-a02-academy-discovery-validation.md). Detenerse para validación.

A03: detalle y acciones reales; contenidos/horariosUTC, Save/interés/retirada, externosseguros y Sharecanónico, retorno filtros/página, sin aprendizaje o inscritos ficticios. PruebasSQL/API/RLS/render/regresiónA02/Events, lint/build y UI320correctos. [Academy A03](http://127.0.0.1:3191/academy) · [Validación A03](task-v21-a03-academy-detail-validation.md). Sin migración nueva o deploy. A04sin iniciar.

A04: gestor20+1/selecciónURL/cursofuera de página, tipos y contextocatálogo, creaciónidempotente recuperable, edición/publicación/arhivo/restauración conpermisos; intereses20+1/identidad/UTC/enlaces y errores.0035índices solo temporal. SQL/API/RLS/concurrencia/render, regresionesEvents/A03, lint/build y móvil320correctos. [Gestor A04](http://127.0.0.1:3193/training-provider/academy?scope=courses) · [Validación A04](task-v21-a04-academy-management-validation.md). Detener para validar.

A05: filas compactas Created/Saved/Interested por rol, totales20+1, retirada con confirmación y contexto privado de retorno perfil/detalle/gestor/intereses; SQL/API/RLS y regresiones correctas, lint/build/TypeScript, UI320 sin desbordamiento. [Courses local](http://127.0.0.1:3195/professionals/11000000-0000-4000-8000-000000000001?tab=courses&savedPage=2&interestedPage=2) · [Validación A05](task-v21-a05-academy-profile-validation.md). A06 no iniciada; detenerse para validar.

A06: comparación HTML/changelog, ciclo integral draft/publicación/catálogo/actividad/retirada/restauración y tres correcciones de ubicación/permisos/recuperación. Pruebas integradas y A01–A05, regresiones Events/perfil, lint/build y UI320/961 correctas. [Academy A06](http://127.0.0.1:3197/academy) · [Validación A06](task-v21-a06-academy-integrated-validation.md) · [Matriz y pendientes](review-v21-academy-prototype-changelog.md). Solo local. Esperar validación antes de continuar.

Siguiente propuesta M01 — Ajuste visual y revisión integrada de My Activity. B03 ya cubre Posts/Comments/Reactions/Saved con datos reales. M01 contrasta composición, tarjetas/contexto, acciones y continuidad con las pestañas privadas del perfil; no amplía el feed a matrícula o aprendizaje. Después S01 — Composición y navegación de Settings, seguida de Cuenta y preferencias por unidades. Solo propuesta; no se ha iniciado desarrollo.

M01: tres columnas y filtros v21, contexto/comentarios integrados en tarjeta sin cambiar Home, navegación por rol a Perfil, recuperación de primera página. Pruebas SQL/RLS/render y regresionesPerfil/Academy, lint/build y UI320/960/961/1280 correctas; guardado/reacción/edición conservados. [My Activity M01](http://127.0.0.1:3199/activity?filter=comments) · [Validación M01](task-v21-m01-my-activity-validation.md). Siguiente S01 — Composición y navegación de Settings, esperar validación/autorización.

S01: diseño900px/lateral220px y navegaciónURL de5apartados, activo/recarga/recuperación, sesiónpropia y herramientas preservadas; otras preferencias/facturación futuras explícitas. Render3roles×5paneles/guardas, M01/120Perfil, lint/build y UI320/760/761 correctos. [Settings S01](http://127.0.0.1:3201/settings) · [Validación S01](task-v21-s01-settings-shell-validation.md). Siguiente propuesta S02 — Configuración de cuenta, esperar validación/autorización.
