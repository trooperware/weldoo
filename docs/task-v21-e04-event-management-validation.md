# V21 E04 — Gestión y permisos de creación

Estado: **validada por el usuario el 17 de octubre de 2026**. E05 — Continuidad con la pestaña Events y cierre integrado autorizada a continuación en local.

No se ha realizado deploy, commit, push, migración remota ni escritura en datos compartidos. `.env.local` permanece intacto. La migración 0023 y todas las altas/cambios de estado se prueban exclusivamente en PostgreSQL temporal.

## Decisión de roles y referencia

Se mantiene la gestión vigente de los **centros de formación activos, con onboarding completo y una entidad de centro propia**. El organizador es esa entidad; el cliente no puede enviar otra entidad o autor. Profesionales y empresas conservan guardados/intereses personales de E03. No se amplía la creación a estos roles ni se habilita inscripción, pago o asistencia. Esto respeta el alcance E04 del plan y la separación acordada en P04 entre contenido creado y actividad personal.

El HTML v21 contiene `openCreateEvent`, `buildCreateEventForm`, el acceso Create event y Created en Events del perfil. El changelog enumera los formularios de creación y las vistas de Events, sin definir un modelo de permisos. El acceso abierto de la demo no se trata como autorización para ampliar roles. Se consulta el código del prototipo y el contenido ya leído del changelog; no se ha eludido la restricción `file://` ni se afirma una comparación de capturas renderizadas del prototipo.

La entrega usa el formulario persistido de gestión de cursos/eventos: tipo, título, descripción, agenda, procesos/topics, fechas, capacidad, precio, ubicación, enlaces y los campos opcionales de E02. Banner, ponentes estructurados, audiencia técnica y plataforma Weldoo simulada del prototipo necesitan modelos propios; no se muestran controles ficticios ni se implementan en esta unidad de permisos. E05 revisará la continuidad e identificará los pendientes del conjunto.

## Comportamiento

- Create event aparece en Events únicamente para un centro autorizado con entidad existente, tanto en la superficie E01 como con E02 activada. Abre `/training-provider/academy?new=event` con Sector event seleccionado. Los cursos conservan el mismo gestor.
- El formulario identifica al centro organizador mediante su entidad pública. La página explica que los eventos publicados aparecen en Events y los cursos en Academy. View public page enlaza directamente al detalle canónico correspondiente.
- Crear esborrador, editar, publicar, archivar, mover a esborrador y volver a publicar funcionan sobre elementos propios. Solo Published tiene detalle/listado público. Guardados e intereses no se eliminan al retirar la publicación.
- Save changes conserva la publicación existente. Move to draft y Archive usan confirmaciones visuales con explicación de visibilidad y reversibilidad. Se elimina Publish existing, que podía ignorar los cambios sin guardar; Publish envía y valida el formulario completo.
- Los campos y la selección se bloquean durante el envío; una referencia evita activaciones duplicadas. Ante errores se conserva el formulario, se libera el bloqueo, se enfoca el aviso y se permite reintentar o recargar. Los fallos de lectura del centro o de sus elementos tienen recuperación.
- Los diálogos usan foco contenido, Escape, bloqueo del desplazamiento de fondo y retorno de foco. El listado lateral tiene desplazamiento propio para mantener accesible el editor con muchos elementos; el formulario funciona sin desbordamiento desde 320 px.

## Validación y datos

Los endpoints verifican sesión, tipo de cuenta, estado activo, onboarding y propiedad del centro antes de validar/escribir. El identificador esperado de sesión detecta un cambio de usuario desde una pantalla antigua. Tanto edición como cambios de estado filtran ID y centro propio, devuelven 404 genérico para un ID ajeno/inexistente y comparan el estado esperado. La actualización condicional detecta cambios de estado entre lectura y escritura; no constituye control de versiones de ediciones simultáneas del mismo estado.

No se aceptan campos desconocidos/repetidos, archivos ni identidad de autor/organizador enviada por el cliente. Notas de descripción, listas y capacidad se validan sin truncado silencioso. Capacidad debe ser un entero entre 1 y el límite de PostgreSQL; las listas admiten hasta 24 elementos. Los enlaces admiten HTTP(S) sin credenciales. Publicar mediante el endpoint de estado también valida los campos guardados.

Las fechas del editor se muestran y se envían explícitamente como **UTC**, igual que el listado, calendario y detalle de E02/E03. La entrada datetime-local se interpreta como UTC en servidor; se rechazan fechas inexistentes y finales anteriores al inicio. La prueba usa tres zonas horarias del servidor y conserva la misma hora. Se normalizan también las fechas devueltas por el transporte de base de datos antes de validar una publicación. Los campos de país/ciudad/idioma siguen la activación E02; omitirlos conserva los valores y enviarlos vacíos los borra. Con E02 desactivada no se escriben columnas nuevas.

Editar conserva el creador original. Las repeticiones de publicar/archivar preservan sus marcas de tiempo existentes. Pasar a esborrador elimina la fecha de publicación; volver a publicar genera una nueva. El servidor responde con mensajes recuperables sin mostrar errores internos de base de datos.

## Migración preparada

`src/db/migrations/0023_academy_management_access.sql`:

- Función `can_manage_academy(uuid)` con ruta de búsqueda fija, ejecución para authenticated y sin acceso PUBLIC. Comprueba la entidad y el perfil activo/completo de tipo training_provider.
- Políticas de INSERT/UPDATE/DELETE de `course_events` restringidas al propietario elegible. Se mantiene el acceso de actualización/borrado del administrador activo preexistente y la visibilidad de lectura.
- Un trigger impide que un miembro cambie el centro organizador o el creador de una fila existente. La administración y el servicio mantienen su capacidad preexistente.

Aplicada solamente a PostgreSQL temporal. `src/db/checks/0023_academy_management_preflight.sql` comprueba RLS, función, políticas y trigger. Es compatible con el esquema base sin las columnas opcionales de 0022. Los filtros de propietario usan la clave primaria y los índices de centro ya existentes; no se añade una consulta por elemento.

La API refuerza los permisos incluso antes de aplicar 0023, pero las restricciones directas de base de datos necesitan esta migración. Antes del futuro deploy se debe comprobar el historial real, aplicar la secuencia autorizada, ejecutar preflight y repetir pruebas de permisos con PostgREST en el entorno destino. El paquete congelado de N02 no contiene esta entrega ni 0023.

## Verificación local

- `scripts/test-v21-event-management-sql.cjs`: endpoints reales y PostgreSQL/RLS; visitante, profesional, empresa, centro sin entidad, inactivo, incompleto, rol cambiado y sesión cambiada; propiedad ajena/inexistente y bloqueo de cambio de centro/creador. Acceso administrativo existente conservado.
- Crear/editar/publicar/archivar/restaurar, visibilidad anónima, retención de intereses/guardados, validación al publicar, marcas de tiempo repetidas, conflictos de estado, formularios malformados/repetidos, URLs, listas, capacidad y fechas. Errores de lectura/escritura recuperables. Preflight correcto; prueba adicional sobre esquema sin 0022 correcta.
- Regresiones E02 (1.205 resultados y edición de metadata del propietario) y E03 (detalle, acciones privadas y curso/evento canónico) correctas.
- Navegador: acceso desde Events, creación de esborrador y publicación, detalle público con organizador/datos persistidos, archivo que retira el detalle, restauración, paso a esborrador confirmado y republicación. Error al crear conserva los campos y enfoca el aviso; reintento correcto. Error general de gestión con recuperación. Acceso Create event ausente para empresa, profesional y visitante.
- 320, 390, 600, 768, 1.024 y 1.280 px sin desbordamiento horizontal. Formulario y confirmación móvil comprobados, incluyendo Tab, Escape, bloqueo y retorno de foco. Datos de muestra restaurados al terminar.
- Lint, tipos y build de producción correctos; sin rutas de muestra en el build principal. Pestaña final sin errores de aplicación. Las respuestas de error controladas durante las pruebas no se ocultan como éxitos.

La prueba local no certifica PostgREST remoto, teléfono físico, notificaciones reales ni carga a escala. El gestor conserva su listado de elementos propios existente; el límite visual con desplazamiento no equivale a paginación de base de datos. No se realizaron comunicaciones externas desde el entorno de muestra.

## Validación del usuario

Previsualización: http://127.0.0.1:3163/training-provider/academy?new=event

1. Como School sample, crear un evento, guardar un esborrador, editarlo y publicarlo.
2. Comprobar el organizador y los campos en View public page; archivar/mover a esborrador y volver a publicar.
3. Cambiar a empresa, profesional o visitante: Create event no debe aparecer. La barra superior solo controla datos temporales.
4. Validar E04 antes de iniciar E05.

Evidencias y scripts de preparación: `../.tmp/reviews/2026-10-17-v21-e04/`. Capturas `weldoo-v21-e04-*.png` en el directorio de evidencias de esta conversación.
