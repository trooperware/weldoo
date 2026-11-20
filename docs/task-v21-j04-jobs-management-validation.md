> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J04 — Gestión de Jobs y permisos de candidatura

Implementada en local, pendiente de aceptación del usuario. Continúa la autorización de avanzar sin validación entre tareas. Solo datos ficticios; no se han enviado notificaciones ni candidaturas a empresas reales.

## Resultado

- Empresa activa, onboarding completo y entidad propia para guardar/cambiar estado/revisar candidaturas. Profesional activo/completo para presentar candidatura; miembro activo/completo para guardar o retirar un guardado propio. UUIDs y sesión esperada comprobados; cuerpos de formulario sin campos repetidos/ajenos y estados JSON estrictos.
- Procesos, materiales, competencias generales y herramientas son campos separados. Se retira la inferencia automática de procesos desde skills y de materiales desde tools. El gestor ofrece los cuatro campos explícitos; los clientes antiguos conservan procesos/materiales omitidos. No se reinterpreta el contenido ya guardado.
- Nuevo cliente evita envíos simultáneos y usa UUID estable al crear, con reintento idempotente y lectura del registro propio. Los clientes anteriores siguen funcionando. Edición mantiene empresa/autor originales y compara estado; los formularios nuevos también envían expectedStatus. Publicar/reabrir valida campos existentes y conserva la primera fecha de publicación.
- Candidatura solo a oferta publicada con modo Weldoo/both y plazo abierto, con fecha límite inclusive en UTC. API y SQL lo aplican; UI muestra cierre cuando venció. Duplicado 409. La copia de perfil a la candidatura sigue siendo la confirmación existente; una notificación fallida no convierte en fracaso una candidatura ya guardada.
- La empresa solo cambia estado/visto de la candidatura; SQL impide sobrescribir mensaje, CV, aspirante u oferta. La propiedad/autor de Jobs también es inmutable para miembros. Se mantiene la administración activa existente. Lecturas previas/privacidad no se amplían.
- URLs de candidatura y CV con http/https sin credenciales; los CV antiguos no seguros no se enlazan. Fechas reales 1900–2100 y listas completas con límite, sin truncar silenciosamente. Guardar exige publicación; retirar guardado propio continúa siendo posible tras despublicar. Botones principales de al menos 44 px.

## Datos y comprobaciones

Migración **0030_jobs_management_access.sql**, tras histórica 0009. Solo se ha aplicado a PostgreSQL desechable. No crea nuevos permisos ni cambia filas. Antes de desplegar: secuencia autorizada, preflight 0030, inspeccionar políticas solapadas, Supabase/PostgREST real y propietario/ajeno/inactivo/incompleto, plazo y cambios de estado. Sin migración remota.

`test-v21-jobs-management-sql.cjs` correcto con APIs reales y PostgreSQL/RLS: roles/sesión, dueño/ajeno, creación repetida sin sobrescribir, campos técnicos sin inferencia y omisión conservada, publicación estable, conflictos de estado, identidades protegidas, candidaturas/duplicados/plazos/modo externo, contenido original protegido, lectura de candidatos del empleador, guardados/retirada y preflight. Notificaciones stubbed. `test-v21-job-detail.cjs`, regresión integrada Events, lint y build correctos. Adaptador de prueba ampliado para joins Jobs/perfiles; no certifica el transporte PostgREST remoto.

Navegador: empresa crea borrador con TIG/Steel/Assembly, publica y recupera esos valores tras recargar/seleccionar la oferta; profesional confirma candidatura y guarda el mismo elemento; empresa ve al candidato correcto y marca Viewed conservando el mensaje original. Capturas de empresa y 390 px sin desbordamiento. Capturas `weldoo-v21-j04-manager-desktop.jpg` y `weldoo-v21-j04-applied.jpg`. Ejemplo en [detalle local](http://127.0.0.1:3185/jobs/551b4604-a2b4-4cfb-b848-cd656f6d33f3). La muestra J04 se incorporó al fixture al actualizar el adaptador para conservar el enlace de revisión después de reiniciar la base. El host puede tener viewport natural 0×0 mientras el usuario está fuera: aplicar emulación explícita para interactuar y restablecerla después.

Continúa J05: requisitos técnicos visibles, continuidad de la pestaña Jobs/editor exacto y revisión final. Los modelos faltantes de rol/posición/inspección y unidades de salario no se declaran resueltos en J04.
