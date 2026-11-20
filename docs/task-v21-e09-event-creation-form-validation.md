# V21 E09 — Formulario específico de creación de eventos

Estado: **validada por el usuario el 18 de octubre de 2026**, al indicar «adelante» después de la entrega de E09 y la propuesta de E10. Implementada el 17 de octubre. E05 conserva su validación formal pendiente.

## Referencia y alcance

Referencia: `openCreateEvent`, `buildCreateEventForm`, `.create-ev-card`, `.ev-type-card`, `.edit-*` y `.create-ev-footer` del [prototipo v21](../../prototype/weldoov21/weldoo-v21.html), principalmente líneas 1467–1505, 2745–2766 y 6459–6589. El [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx) menciona las vistas y formularios de Events y la integración de pestañas; los detalles del formulario proceden del HTML/CSS/JS.

Se han leído las fuentes del disco y revisado la aplicación renderizada. No se ha eludido la restricción de acceso `file://` ni se certifica equivalencia píxel a píxel entre dos capturas renderizadas. Los documentos son referencias, no autorización para ampliar roles o escribir datos compartidos.

Alcance original de E09 (portada completada posteriormente en [E10](task-v21-e10-event-cover-validation.md)): E09 separa el formulario de creación con **los campos que ya tienen persistencia**. Portada, audiencia por roles, expectativas, ponentes/agenda por días, dirección separada y proveedor de videoconferencia requieren ampliaciones propias. No hay controles de carga o generación de sala sin almacenamiento/integración detrás. El editor compartido permanece disponible para editar, publicar, archivar y recuperar el elemento guardado.

## Pantalla y campos

- Ruta propia `/events/create`, cabecera Create event, columna de perfil de 225 px en escritorio y formulario de hasta 680 px. Tarjeta blanca de radio 12 px y padding 24 px (20 px en móvil), etiquetas y campos ajustados a `.edit-*`.
- Selector In person / Virtual con tarjetas de 14 px de radio, iconos de 26 px, selección índigo y radios nativos accesibles con teclado. Cambiar de modalidad conserva el borrador de campos mientras se edita; el envío incluye únicamente los datos correspondientes a la modalidad elegida.
- Identidad real del organizador; título, descripción, temas y procesos; fecha inicial/final, hora inicial/final en UTC, capacidad y precio; idioma, ubicación/ciudad/país o Meeting URL; Registration URL y agenda por líneas.
- Topics y Welding processes permiten añadir y retirar etiquetas. El texto escrito pero aún no añadido se incluye al guardar. Se eliminan duplicados en el cliente; límites de 24 elementos y 100 caracteres también se verifican en servidor.
- País/ciudad/idioma solo se muestran y escriben con Events discovery activado. La creación básica funciona sin la migración opcional 0022. No se modifica la activación principal.
- Cancel, Save as draft y Publish event, con áreas de al menos 44 px. Confirmación Weldoo al cancelar cambios sin guardar y aviso al cerrar/recargar una edición pendiente. Los campos y acciones se bloquean durante el envío.
- Errores por campo y resumen enfocado con enlaces a los controles, nombres accesibles estables y texto conservado tras errores. Los controles nativos de fecha/hora sincronizan eventos input y change.
- Recibo de borrador/publicación con título y estado realmente guardados, enlace al gestor exacto, detalle para publicados, retorno al contexto y Create another event. No se permite reenviar accidentalmente el formulario ya confirmado.

## Validación y persistencia

Nuevo `POST /api/events`, exclusivo de creación. Comparte la autorización de gestión E04: usuario autenticado, activo, onboarding completo y perfil/entidad de centro propios. Comprueba cambio de sesión con `X-Weldoo-Viewer`. El servidor fija `sector_event`, organizador y creador; rechaza identificadores, tipos o propietarios enviados en el cuerpo, campos repetidos y archivos.

Título y descripción mantienen los mínimos existentes de 3 y 20 caracteres, también para borradores. Publicar desde este formulario exige una fecha inicial y, para Virtual, una URL de reunión HTTP(S) sin credenciales. Los borradores admiten fecha/enlace pendientes. Se validan fechas reales de 1900–2100, horas HH:MM, orden temporal, capacidad entera y límites de texto/listas.

Las horas se interpretan explícitamente en UTC. Sin fecha final, una hora final usa la fecha inicial; una hora vacía usa 00:00. Sin ninguna fecha, el borrador no genera timestamps a partir de las horas por defecto. Virtual persiste `location=Online` y su URL; los metadatos de ciudad/país presenciales no se envían para Virtual. Interested sigue siendo interés, sin inscripción, reserva ni pago.

Cada intento de creación utiliza un UUID estable en `X-Weldoo-Event-Request`. La clave primaria y una consulta del recibo bajo RLS impiden duplicados en reintentos y solicitudes simultáneas. Recuperar un recibo no actualiza el evento: devuelve el título/estado almacenados, incluso si el usuario cambió el formulario después de una respuesta incierta. Un identificador ajeno o de curso no entrega su recibo ni altera sus datos.

No hay migración nueva, cambio de dependencias ni ampliación de permisos. La gestión posterior conserva sus endpoints y validadores anteriores; los requisitos de publicación descritos aquí son los de la nueva creación, no una migración de eventos históricos.

## Navegación

- Create event de la barra pública conserva filtros, vista y mes aplicados; My Events conserva las páginas independientes y el perfil propio.
- La ruta antigua `/training-provider/academy?new=event` redirige al formulario nuevo. Los enlaces de edición con `item` siguen abriendo el elemento propio concreto.
- Cancelar o seguir el retorno del recibo restaura el contexto público o privado validado. El gestor admite también retorno seguro al listado/calendario, además de My Events. Una URL externa, de otra actividad privada o inválida se sustituye por Events.

## Verificación

- **Nuevo `scripts/test-v21-event-creation-sql.cjs`: correcto**, con endpoint y PostgreSQL/RLS reales: roles/sesiones, ausencia de entidad, sobreescritura de tipo/propietario, cuerpo estricto, fechas/horas, límites y URLs, borradores privados, campos publicados, modalidad, UTC en tres zonas del servidor, reintentos/concurrencia, respuesta perdida tras commit, rechazo de IDs ajenos/de curso, errores de lectura, retornos protegidos y operación sin 0022.
- **`scripts/test-v21-event-management-sql.cjs`: correcto**. Gestión E04, publicación/archivo/restauración, estados obsoletos, permisos y errores permanecen.
- **`scripts/test-v21-events-integrated-sql.cjs`: correcto**, adaptado para distinguir `/events/create` de los enlaces de detalle y comprobar su retorno privado. Se añaden cobertura de retorno público del gestor y redirección del acceso antiguo. Tres roles, totales, privacidad, páginas vacías y acciones permanecen.
- Navegador: errores iniciales y foco del resumen; cambio presencial/virtual y recuperación de ubicación; rango final anterior rechazado; fecha/hora corregidas y publicación presencial con precio, capacidad, idioma, registro, agenda y temas (incluido el texto pendiente de Add) visibles en el detalle.
- Navegador: borrador sin fechas desde My Events con páginas 2, Cancel → Keep editing, error simulado tras guardar y reintento al mismo recibo; el gestor abre el borrador exacto y conserva las páginas. Created pasa de 44 a 46 tras un publicado y un borrador, sin un tercer evento por el reintento.
- Navegador: selección Virtual mediante flecha del teclado, URL de reunión requerida al publicar y enlace correcto después de publicar. Acceso antiguo redirige; Cancel limpio recupera calendario de noviembre, España e English.
- **320, 390, 480, 481, 600, 960, 961 y 1280 px** sin desbordamiento ni controles fuera del formulario. Pie con acciones visible sobre la navegación móvil. Vista final limpia sin errores ni avisos de consola.
- Lint, TypeScript y build de producción correctos; `/events/create` y `/api/events` incluidos y ninguna ruta de revisión en el build principal. No se certifica PostgREST remoto ni un teléfono físico.

## Validación del usuario

[Abrir E09](http://127.0.0.1:3173/events/create?returnTo=%2Fevents%3Fcountry%3DES%26language%3Den%26view%3Dcalendar%26month%3D2026-11), como School sample.

1. Revisar las tarjetas de modalidad, campos y pie en escritorio y móvil.
2. Probar Save as draft, Publish event y errores; abrir el elemento guardado y volver al contexto.
3. E09 validada el 18 de octubre; se autorizó **E10 — Portada de Events en creación, tarjetas y detalle** en local. Audiencia, expectativas, ponentes, plataformas, compartir y calendario externo siguen como ampliaciones separadas.

Copia de revisión `/private/tmp/weldoo-e09-review`, aplicación en 127.0.0.1:3173 y base desechable en 127.0.0.1:3172. Solo se crean datos de muestra en esa base. No se copian archivos de entorno, no hay escrituras compartidas, deploy, commit, push ni migración remota. `.env.local` y los flags principales permanecen.

Evidencias: `weldoo-v21-e09-create-desktop.jpg`, `weldoo-v21-e09-create-mobile.jpg`, `weldoo-v21-e09-create-actions-mobile.jpg` y `weldoo-v21-e09-browser-results.json` en el directorio de esta conversación. Fuentes y preparación: `../.tmp/reviews/2026-10-17-v21-e09/`.
