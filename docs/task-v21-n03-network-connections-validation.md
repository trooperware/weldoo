# V21 N03 — Invitaciones, conexiones y contactos en común

Actualización N05: la vista temporal de esta unidad se ha detenido al consolidar la revisión. Usar [Network N05](http://127.0.0.1:3141/network); los enlaces anteriores quedan como registro de la validación y sus capturas se conservan.

Estado: **implementada y validada por el usuario el 17 de octubre de 2026**. Revisión del 17 de octubre de 2026. El usuario autorizó continuar el desarrollo local y aplazar el deploy. N01 está validada; N02 conserva su revisión local y queda pendiente de confirmación formal. El usuario autorizó continuar con N04 en local.

## Invitaciones y estados

El resumen de Network muestra hasta tres invitaciones recibidas y el total completo de solicitudes pendientes, mediante recuento exacto. Manage invitations separa Received y Sent, conserva la pestaña en la URL y pagina en lotes de 20, con orden estable por fecha e ID. Los totales no dependen del tamaño del lote ni del límite de filas de Supabase. Después de vaciar la última página se puede volver a la primera.

Las identidades enlazan al perfil profesional o a la entidad de empresa/centro correspondiente; el ID de cuenta se mantiene separado del ID de entidad. Si un perfil deja de estar disponible, se conserva su solicitud pendiente con identidad genérica y se permite ignorarla o retirarla, sin ofrecer aceptación. Las imágenes tienen alternativa y las notas largas se adaptan al móvil.

Las acciones reutilizan los endpoints y relaciones existentes:

| Estado | Acción y resultado |
|---|---|
| Sin relación activa | Connect abre una nota opcional de hasta 300 caracteres; Send request crea la solicitud. |
| Enviada | Pending permite cancelar; en Sent se usa Withdraw. |
| Recibida | Solo el destinatario puede aceptar o ignorar. |
| Aceptada | Connected, sin volver a enviar una solicitud. |
| Rechazada/cancelada | Puede iniciarse una nueva solicitud; la relación histórica no se convierte en pendiente. |

Se impide doble envío durante la operación. Tras éxito se actualiza el estado inmediato y se recuperan los datos del servidor. Un cambio recibido desde el servidor sustituye el estado local anterior aunque React conserve la tarjeta. Los conflictos 404/409 provocan actualización; los errores de transporte o JSON muestran una salida de recuperación, sin anunciar éxito. Refresh status permite comprobar si una respuesta perdida había llegado a guardarse. El diálogo usa foco contenido, Escape, restauración de foco y bloqueo durante envío.

Los endpoints verifican sesión e identidad del servidor, UUID, JSON y tipos, tamaño de nota, perfil activo/completado y participantes. No aceptan un actor indicado por el cliente. La aceptación comprueba también disponibilidad del solicitante. Se conservan el índice de pareja activa, RLS, las condiciones de actualización sobre estado pendiente y el trigger de transiciones. La notificación de solicitud enlaza a su gestión. No se añade envío de mensajes en N03.

## Fuente autorizada de contactos en común

Se prepara la migración **0019_network_mutual_connections.sql**, sin aplicarla a Supabase. Añade dos índices parciales de conexiones aceptadas y una RPC limitada a la intersección entre el usuario actual y hasta 50 cuentas de destino. La identidad procede siempre de `auth.uid()`; no existe parámetro para escoger otro observador.

Solo se cuentan relaciones aceptadas en ambos lados y miembros activos con onboarding completo. Se excluyen el usuario actual, el destino, solicitudes pendientes/rechazadas/canceladas, perfiles inactivos y cuentas administrativas. El recuento se calcula al leer; no se almacena una cifra que pueda quedar desactualizada.

Una llamada por lote obtiene los recuentos de las tarjetas o invitaciones visibles. Al abrir el diálogo se consulta una sola cuenta y una página de hasta 20 miembros, ordenados por nombre/ID. La respuesta contiene únicamente ID público de perfil, nombre, titular, avatar y enlace público; no devuelve aristas, notas, correos ni relaciones que no sean compartidas con el observador.

Las políticas de participante siguen impidiendo leer directamente conexiones entre otras cuentas. Para calcular su intersección, la RPC usa derechos de definidor con comprobaciones explícitas de identidad/actividad, `search_path` vacío, objetos cualificados y ejecución retirada de `PUBLIC`/`anon`; solo `authenticated` puede ejecutarla. Esta elección sigue las precauciones descritas por [Supabase para funciones de base de datos](https://supabase.com/docs/guides/database/functions) y [PostgreSQL para SECURITY DEFINER](https://www.postgresql.org/docs/current/sql-createfunction.html).

La activación es independiente de Perfil: `WELDOO_NETWORK_MUTUALS_V21_ENABLED=false` por defecto. Desactivada, no se llama a la RPC ni se presentan cifras inventadas. Activada, un fallo conserva el directorio y deja el dato desconocido; el diálogo ofrece reintento. Cero solo se muestra cuando procede de una lectura correcta. La API exige sesión, valida destino/página y responde con `private, no-store`.

Antes de activar en un entorno real: revisar/aplicar 0019 tras las migraciones existentes, ejecutar `src/db/checks/n03-network-preflight.sql`, verificar permisos con las cuentas de prueba y después activar la configuración privada y volver a desplegar. No se usa un cliente administrador para estas lecturas.

## Verificación

```sh
node scripts/test-v21-network-connections.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-connections-sql.cjs
node scripts/test-v21-network-directory.cjs
node scripts/test-v21-network-filters.cjs
npm run lint
npm run build
```

| Comprobación | Evidencia local |
|---|---|
| Endpoints reales con cliente controlado | JSON/tipos/UUID inválidos, notas largas, sesión/actividad, actor ajeno, duplicado, conflicto y carrera; aceptar/ignorar/cancelar y destino de notificación. |
| Invitaciones | Resumen de tres con total de 44; páginas de 20/20/4 sin repetidos; perfil no disponible y error recuperable de lectura. |
| Contactos en común | Configuración desactivada sin RPC, lote correcto, dato desconocido ante fallo, API sin caché y parámetros limitados. |
| PostgreSQL temporal | Permisos de función y search path, RLS del grafo original, usuario ajeno/anónimo/inactivo/incompleto, exclusión de estados y perfiles, enlaces de entidad, 25 contactos en páginas 20/5 y recuento tras retirar una relación. |
| Transiciones SQL | Solo destinatario acepta/rechaza y solo solicitante cancela; sin acceso ajeno, cambio de relación aceptada ni duplicado/conexión propia. |
| Regresión | N01/N02, 120 casos de páginas de Perfil, integración de los tres roles y seis pruebas de acceso privado. |

El cliente controlado verifica las rutas y consultas; las políticas se prueban por separado en PostgreSQL temporal. La simulación de navegador no es una instancia PostgREST ni certifica la persistencia en Supabase.

## Validación en navegador

Vista aislada: [N03 local](http://127.0.0.1:3137/network). Reutiliza componentes, consultas y endpoints del candidato con un cliente de muestra en memoria. No contiene archivos de entorno privados; las notificaciones están anuladas y las demás rutas quedan bloqueadas o devuelven al directorio. El selector permite revisar Alex, Blair, empresa y centro; Reset sample restablece los datos locales.

Recorrido para revisar:

1. Aceptar/ignorar desde el resumen; abrir Show all, cambiar Received/Sent y probar paginación y Withdraw.
2. Buscar Blair, conectar con una nota y cambiar a Blair para aceptar. Volver a Alex y actualizar para ver Connected.
3. Abrir los contactos en común, comprobar el perfil compartido y un caso con cero coincidencias.
4. Revisar el mismo recorrido en móvil; reiniciar los ejemplos al terminar.

La prueba de navegador automatizada cubre además respuesta perdida/reintento, aceptación desde una segunda sesión con tarjeta antigua, recuperación de conflicto, error/reintento del diálogo y tamaños de 320, 390, 768 y 1440 px. Las capturas quedan en la carpeta de evidencias de esta conversación.

Resultado: pruebas, lint, tipos y build de producción correctos. El build solo añade la API de contactos en común; no contiene la simulación ni rutas de revisión. La comprobación de tres credenciales locales conocidas sobre 452 archivos de fuentes/cliente no encontró coincidencias; es una comprobación de valores conocidos, no una auditoría completa de secretos.

- [Network en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n03-network-desktop.png).
- [Invitaciones en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n03-invitations-mobile.png).
- [Contactos en común en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n03-mutual-desktop.png).
- [Contactos en común en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n03-mutual-mobile.png).

Aplicación con datos actuales: [Network local](http://127.0.0.1:3133/network), con contactos en común desactivados hasta su activación. No se ha cambiado `.env.local`, aplicado migraciones remotas, modificado perfiles/conexiones/mensajes compartidos, hecho commit ni publicado. El paquete de deploy anterior es una instantánea hasta N02: deberá regenerarse con N03 cuando se retome la publicación.
