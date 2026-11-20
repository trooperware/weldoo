# V21 N04 — Continuidad con People y Message

Actualización N05: la vista temporal de esta unidad se ha detenido al consolidar la revisión. Usar [Network N05](http://127.0.0.1:3141/network); los enlaces anteriores quedan como registro de la validación y sus capturas se conservan.

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario autorizó continuar con **N05 — Cierre integrado de Network y People**, en local. No se ha publicado ni aplicado SQL remoto.

## Continuidad de identidad y navegación

People lista únicamente conexiones aceptadas con miembros activos y onboarding completado. Comparte la misma fuente de miembros elegibles con la búsqueda de destinatarios de Messages. Los perfiles no disponibles se filtran antes de formar cada página: ya no consumen huecos de una página visible. Se recorren lotes de 200 con orden estable por fecha/ID, sin depender del límite de 1.000 filas de una respuesta. La consulta falla de forma recuperable si un lote no puede leerse; no presenta una página parcial como definitiva.

Los enlaces de perfil usan el ID público del profesional o el ID de entidad de empresa/centro. Message utiliza siempre el ID de cuenta del participante, también cuando el nombre/avatar se obtiene de una organización. Si una cuenta tiene varias entidades ambiguas se conserva su identidad de cuenta sin inventar un enlace de entidad.

Message desde People, Network conectado o un perfil ajeno abre el inbox existente. **Abrir no envía un mensaje ni crea una conversación vacía.** Si ya hay un chat directo autorizado, se abre con su URL `/messages?conversation=...`. Si no existe, se abre New message con el destinatario preseleccionado y el texto vacío. La conexión se vuelve a verificar en servidor. Los enlaces inválidos, repetidos, ajenos o de destinatarios que ya no están disponibles ofrecen recuperación sin elegir silenciosamente otra conversación.

La URL de conversación permite recargar un historial ya abierto incluso después de retirar la conexión: RLS sigue exigiendo pertenencia. Back en móvil devuelve a la lista y actualiza la URL; recargar no vuelve a abrir automáticamente el primer chat. La cabecera del inbox enlaza al perfil/entidad correcto.

## Retirada y estados obsoletos

People incluye Remove connection con confirmación Weldoo. Explica que dejarán de poder enviarse mensajes hasta reconectar y que se conservará el historial. La nueva operación DELETE reutiliza la relación existente; valida sesión, actividad, UUID, participante y estado aceptado en la propia eliminación. No borra conversaciones ni mensajes.

Tras retirar, People y los botones de Network se actualizan desde el servidor. Una conversación anterior permanece legible para sus participantes, con la escritura desactivada y una explicación. Una tarjeta o borrador antiguo no autoriza el envío: cada POST comprueba de nuevo la conexión y el estado del miembro, y la base de datos vuelve a exigirlo al escribir.

Los fallos de transporte, respuestas no JSON y conflictos conservan el borrador y muestran recuperación. No hay reenvío automático ante una entrega incierta; se pide comprobar el inbox antes de repetir. Un fallo al marcar leído después de guardar un mensaje no convierte un envío ya guardado en un falso fallo. Los contadores locales de lectura solo se limpian tras confirmación del servidor. Búsqueda de destinatarios y carga del inbox tienen reintento explícito.

El diálogo compartido admite apertura inicial desde una URL y render de servidor, sin acceder a `document` antes de montar. Mantiene foco contenido, Escape y bloqueo mientras se envía. El destinatario preseleccionado se muestra separado de la búsqueda para evitar sugerencias ajenas a la selección.

## Migración local 0020 y permisos

`0020_direct_message_continuity.sql` conserva tablas, mensajes y RPC de envío existentes. No crea otro inbox. Prepara estos refuerzos:

- Solo reutiliza conversaciones de exactamente dos participantes, con elección determinista si existen duplicados antiguos. No fusiona ni elimina historiales anteriores.
- Serializa el primer envío desde ambos participantes bloqueando la misma fila de conexión aceptada antes de buscar/crear la conversación. La retirada de esa relación respeta el mismo bloqueo. Se usan [bloqueos de fila de PostgreSQL](https://www.postgresql.org/docs/17/explicit-locking.html).
- Verifica actividad y onboarding de ambos miembros al enviar por RPC o por inserción de respuesta; una relación pendiente, retirada o inexistente no permite mensajes.
- Hace inmutable la identidad de las filas de participante y evita incorporar un tercero a un chat directo. Las políticas existentes ya bloqueaban mover una fila propia a un chat ajeno; no se presenta esa protección como una vulnerabilidad explotable comprobada. La prueba sí confirma que la política anterior del creador permitía añadir terceros.
- Mantiene RLS y la ejecución autenticada de `send_direct_message`; fija `search_path` vacío y nombres cualificados. Hace explícitos los permisos mínimos de lectura del inbox, inserción de respuesta y actualización de lectura, sin confiar en concesiones predeterminadas de una instalación.

Antes de desplegar: comprobar las migraciones base de Messages 0010–0013, revisar/aplicar las migraciones pendientes en orden hasta 0020, ejecutar `src/db/checks/n04-message-preflight.sql` y validar con cuentas de prueba autorizadas. El preflight devuelve metadatos, permisos, estado RLS y un recuento agregado de parejas con varios chats directos; no muestra identidades ni cuerpos de mensajes.

Esta unidad no añade una configuración de activación: usa la RPC existente y es compatible con su firma anterior. Los refuerzos de base de datos de 0020 siguen **pendientes en Supabase**. Las configuraciones de Perfil y contactos en común permanecen independientes y no se ha cambiado `.env.local`.

## Pruebas y límites

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-messages-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-profile-tabs.cjs
node scripts/test-v21-profile-integrated-pages.cjs
node scripts/test-v21-network-connections.cjs
node scripts/test-v21-network-directory.cjs
node scripts/test-v21-network-filters.cjs
npm run lint
npm run build
```

La prueba de N04 ejecuta los handlers, consultas, RPCs, triggers y políticas reales sobre PostgreSQL temporal con concesiones de tabla deliberadamente amplias. Cubre los tres roles, reutilización desde ambos participantes, exclusión de grupos, identidad inmutable, incorporación de terceros, acceso ajeno/anónimo, perfiles inactivos/incompletos, JSON/UUID/tamaño inválidos, retirada y borrador obsoleto, historial conservado y fallo de lectura posterior a un envío guardado. Comprueba preflight antes/después y paginación con 1.220 conexiones, perfiles inactivos al principio y búsqueda literal con comas, comillas, paréntesis y comodines.

Los bloqueos están implementados y se comprueba la reutilización en ambos sentidos. PostgreSQL temporal de un proceso no constituye una prueba de carga concurrente con sesiones independientes. La fuente paginada de miembros evita pérdidas por lote, pero una búsqueda que no encuentra coincidencias aún recorre conexiones autorizadas; una red de gran volumen necesitará una consulta indexada específica. La carga histórica del inbox conserva su arquitectura y límites anteriores; N04 no implementa paginación completa de historiales largos.

El navegador usa las páginas, consultas y endpoints reales con un adaptador hacia PostgreSQL temporal local; no es una instancia PostgREST. La validación de Supabase, sus concesiones reales, realtime y sesiones reales queda separada para el entorno de destino.

Resultados locales: lint, tipos y build de producción correctos; regresiones de N01/N02/N03, 120 casos de páginas de Perfil, integración de los tres roles y seis pruebas de acceso privado correctos. El build no incluye rutas de revisión. En navegador pasan los recorridos con dos sesiones, los tres roles y anchuras de 320, 390, 768 y 1440 px, sin errores JavaScript ni peticiones externas. Se comprueban cancelación sin envío, apertura sin creación, error/reintento conservando el borrador, fallo de marcado leído, retirada confirmada y Back/recarga en móvil.

- [People en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n04-people-desktop.png).
- [People en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n04-people-mobile.png).
- [Conversación en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n04-message-desktop.png).
- [Conversación en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n04-message-mobile.png).

## Vista de validación

- [People de Alex, segunda página](http://127.0.0.1:3139/professionals/11000000-0000-4000-8000-000000000001?tab=people&peoplePage=2).
- [Network de muestra](http://127.0.0.1:3139/network) y [Messages de muestra](http://127.0.0.1:3139/messages).

El selector permite alternar Alex, Blair, empresa, centro, un miembro sin conexión y visitante. Reset sample restablece exclusivamente la base temporal local. No se copian archivos de entorno privados; las notificaciones externas y las rutas ajenas al recorrido de revisión están desactivadas. Solo se ajusta la altura del inbox en la copia para dejar espacio a la barra de revisión.

Para revisar: abrir Message de la empresa y comprobar el historial existente; abrir Blair y cancelar sin enviar; escribirle, cambiar a Blair y responder; volver a Alex, retirar la conexión con confirmación y comprobar que desaparece de People mientras el chat conserva su historial y bloquea nuevos envíos. Repetir los enlaces de empresa/centro y Back en móvil.

La aplicación local con datos actuales sigue en [Network](http://127.0.0.1:3133/network). Las pruebas automatizadas no escriben en Supabase. No hay commit ni deploy. El paquete preparado hasta N02 es una instantánea anterior y debe regenerarse con N03/N04 y las migraciones 0019/0020 antes de publicar.
