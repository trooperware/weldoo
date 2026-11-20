# V21 E05 — Continuidad con la pestaña Events y cierre integrado

Estado: **implementada y revisada en local; pendiente de validación del usuario**. E04 fue validada y E05 autorizada el 17 de octubre de 2026. Tras validar E05 se propondrá comenzar Jobs, con una primera unidad definida por separado.

**Revisión de fidelidad posterior:** la [comparación explícita con el prototipo y el changelog](review-v21-events-prototype-changelog.md) identifica diferencias en My Events, filtros, detalle y formulario, además de funciones demo fuera del alcance implementado. El cierre funcional E01–E05 no certifica equivalencia completa. El usuario validó [E06 — Ajuste visual de My Events al prototipo v21](task-v21-e06-my-events-visual-validation.md) y [E07/filtros](task-v21-e07-events-filter-design-validation.md); después validó [E08/detalle visual](task-v21-e08-event-detail-visual-validation.md) y validó [E09/formulario](task-v21-e09-event-creation-form-validation.md) el 18 de octubre, validó [E10/portada](task-v21-e10-event-cover-validation.md) el mismo día y validó [E11/público y expectativas](task-v21-e11-event-content-validation.md); [E12/agenda y ponentes](task-v21-e12-event-program-validation.md) fue validada por el usuario el 18 de octubre; [E13/ubicación y dirección](task-v21-e13-event-location-validation.md) fue validada por el usuario el 18 de octubre; [E14/plataforma virtual](task-v21-e14-event-platform-validation.md) está implementada en local, pendiente de validación. Esto no da E05 por validada ni cierra las demás diferencias.

No se ha hecho deploy, commit, push, migración remota ni modificación de datos compartidos. `.env.local` permanece intacto. No se añade una migración: la copia de revisión aplica 0022 y 0023 solamente a PostgreSQL temporal. Las notificaciones se sustituyen por una función vacía durante las pruebas.

## Alcance y continuidad

Se contrasta `buildMyEvents` y su integración en las pestañas del perfil con el código del prototipo v21 y el changelog ya revisado. Se respeta la elección del usuario de separar contenido creado de guardados/intereses personales. Los datos y permisos simulados del prototipo son referencias, no autorizaciones para ampliar roles o escribir en servicios compartidos. No se elude el bloqueo de `file://` ni se afirma una comparación de capturas renderizadas del prototipo.

| Cuenta | Events propio | Gestión |
|---|---|---|
| Profesional | Interested y Saved personales | Retirar interés/guardado |
| Empresa | Interested y Saved personales | Retirar interés/guardado; no creación de eventos |
| Centro | Created events, Interested y Saved personales | Crear, abrir el editor del evento concreto y revisar intereses |
| Visitante u otro propietario | Perfil público; no pestañas/actividad privada | Acciones públicas autorizadas de E01–E04 |

Las secciones se mantienen bajo la única cabecera del perfil. Se añade el icono de calendario alternativo sin inventar imágenes. No se incorporan asistentes, plazas libres, registros, inscripciones o recuentos totales ficticios. La paginación sigue siendo independiente por sección, con 20 filas y una adicional para calcular Next, orden estable por fecha/ID y recuperación mediante Previous desde una página vacía.

Las filas de Events usan la misma presentación que el listado/detalle: intervalos UTC, final exclusivo a medianoche, Date TBC y ubicación Online para eventos virtuales. Los cursos siguen en Courses; empleos, candidaturas y otros guardados conservan sus fuentes existentes. Los campos necesarios para esta presentación ya pertenecen al esquema base.

## Acciones y navegación

- Remove saved y Withdraw interest actúan desde la pestaña mediante los endpoints de E03. La confirmación explica el efecto y distingue interés de inscripción externa. Son bajas por sesión/objetivo, sin aceptar otra identidad de propietario.
- Un error mantiene la fila, muestra el mensaje y permite reintentar. Se bloquean solicitudes duplicadas; al retirar correctamente se refresca el servidor y el foco pasa a la sección conservada, incluso si desaparece la última fila.
- El detalle abierto desde la pestaña incorpora Back to My Events y conserva sus páginas de Created/Interested/Saved. El retorno solo admite la URL del perfil de la sesión activa, `tab=events` y páginas válidas; otro perfil, destino externo, pestaña distinta, hash y parámetros repetidos/extra no se aceptan. La URL solo restaura navegación: las consultas vuelven a autenticar y verificar propiedad.
- Los accesos públicos desde Events mantienen el retorno de E02 al listado/calendario y sus filtros. No se sustituyen por retornos al perfil.
- Created events conserva el detalle público para Published y ofrece Manage event para abrir el editor de ese ID. Los borradores/retirados propios abren directamente su gestión. El servidor comprueba que el ID solicitado figure entre los elementos del centro; un ID inválido, inexistente o ajeno muestra indisponibilidad sin cargar un editor ajeno.
- Create event y Manage courses and events conservan el retorno a la pestaña; el editor y View public page mantienen ese contexto. Review interests conserva su acceso existente.

## Privacidad y límites

Se mantiene la frontera de `getOwnProfileTabData`: usuario autenticado igual al propietario, rol real coincidente, perfil activo y onboarding completo antes de consultar actividad. Cada relación privada filtra el usuario autenticado y queda sujeta a RLS. Solo el centro obtiene Created, filtrado por su entidad; E04 no habilitó creación en empresas/profesionales.

Un evento ajeno no publicado que resulte inaccesible por RLS se omite, como en P04; la relación interna permite separar Events de Courses sin revelar contenido oculto. Los retirados propios que el centro todavía puede leer muestran su estado y gestión. No se añade una consulta privilegiada para reconstruir eventos ocultos de otras entidades.

No cambia la política de inscripción: Interested no confirma matrícula, plaza, pago ni asistencia. Tampoco se implementan en E05 las funciones del prototipo que requieren modelos adicionales: banner/ponentes/audiencia estructurados, plataforma virtual propia, Share event simulado o eliminación definitiva de un evento con datos asociados. La retirada pública sigue el archivo/esborrador reversible de E04. El gestor conserva su listado propio existente; su desplazamiento visual no equivale a paginación de base de datos.

El cierre corresponde a las unidades E01–E05 y al modelo persistido autorizado, no a una certificación de todas las funciones demo o del entorno remoto. Los pendientes de datos/activación y las validaciones reales históricas se mantienen explícitos; no se dan por cerradas N02/N05 ni las sesiones Supabase remotas por estas pruebas locales.

## Verificación

- `scripts/test-v21-events-integrated-sql.cjs`: consultas, páginas y handlers reales contra PostgreSQL/RLS con 0023. Tres roles, 25 eventos adicionales, páginas 20/6 sin repetidos, independencia de secciones, cursos excluidos, fechas UTC/Online, retirada y restauración por cuenta, retorno al mismo perfil/páginas, acceso al editor concreto y archivo/restauración reflejados en Created.
- Retornos externos/ajenos/malformados y repetidos rechazados; invitado y otra cuenta no realizan lecturas privadas de ese propietario. Error de guardados conserva Retry con paginación. ID de edición inválido recuperable. Previsualización no modifica datos compartidos.
- Regresión SQL de pestañas P04 correcta sobre el esquema sin 0022. Se actualiza únicamente la expectativa del enlace de borrador de evento, que ahora lleva al editor concreto. 120 casos reales de páginas (tres roles, cuatro espectadores, cinco pestañas y activación off/on) correctos.
- Regresión de integración Perfil/Home/Network correcta para los tres roles. E02: 1.205 resultados y edición de metadata del centro; E03: detalle/acciones; E04: permisos/gestión/preflight y compatibilidad sin 0022; todas correctas.
- Navegador: los tres roles y visitante recorren Home, Network, perfil y Events. Solo el propietario obtiene actividad y solo el centro Created/creación. Detalle → My Events conserva las tres páginas. Manage event abre el título/ID correcto y vuelve al mismo contexto.
- Retirada real de guardado e interés, reintento controlado sin desaparición falsa, foco de sección tras éxito y retirada de la última fila de la segunda página; Previous recupera 20 filas manteniendo las otras secciones. Error de lectura, Retry con páginas y recuperación comprobados.
- 320, 390, 600, 768, 960 y 1.280 px sin desbordamiento; una sola cabecera h1 de perfil. Confirmación móvil, Escape y retorno de foco revisados. Las muestras iniciales usaban cuatro filas en página 2; la muestra final tiene una por sección para facilitar su validación. Es un conjunto temporal, no datos de producto.
- Lint, tipos y compilación de producción correctos; sin rutas `/review` en el build principal. Pestaña final nueva sin errores de aplicación. Datos de muestra restaurados antes de entregar.

Estas pruebas no certifican PostgREST remoto, un teléfono físico, notificaciones reales ni comportamiento con carga. Las migraciones 0022/0023 y sus preflights necesitan ejecución autorizada y comprobaciones en el destino antes de publicar. El paquete de deploy congelado en N02 debe regenerarse.

## Validación del usuario

Previsualización final: http://127.0.0.1:3165/professionals/11000000-0000-4000-8000-000000000001?tab=events&interestedPage=2&savedPage=2

1. Revisar Interested/Saved, abrir el detalle y volver conservando la página.
2. Retirar guardado/interés, recargar y recuperar Previous si queda vacía la segunda página.
3. Cambiar a School sample y revisar Events propio: Created, Create event y Manage event deben separar la gestión de sus intereses/guardados personales.
4. Cambiar a empresa o visitante y comprobar la separación de permisos.
5. Validar E05 antes de comenzar Jobs o preparar un deploy.

La barra de muestra selecciona cuenta/errores y restaura solamente la base temporal. Scripts y evidencias: `../.tmp/reviews/2026-10-17-v21-e05/`. Capturas `weldoo-v21-e05-*.png` en el directorio de evidencias de esta conversación.
