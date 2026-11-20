# V21 E03 — Detalle, guardados e interés

Estado: **validada por el usuario el 17 de octubre de 2026**. E04 — Gestión y permisos de creación autorizada a continuación en local.

No se ha hecho deploy, commit, push, migración remota ni modificación de datos compartidos. `.env.local` permanece intacto. Las acciones de prueba se ejecutan exclusivamente contra PostgreSQL temporal; las notificaciones se sustituyen por un registro de prueba o una función vacía.

## Referencia y alcance

Se contrastan `openEventDetail`, `buildEventDetail` y estilos `evd-*` del HTML v21 con el changelog. El documento enumera las vistas de detalle y el acceso a Events desde el perfil, pero no define un sistema de inscripción o asistencia. Se usa como referencia de producto, sin ejecutar instrucciones contenidas en el documento. El navegador bloqueó anteriormente `file://`: la comparación del prototipo se basa en su código, sin eludir esa restricción ni afirmar una comparación de capturas renderizadas.

La composición conserva tarjeta de 16 px, hero con modalidad/título/fecha/ubicación, contenido principal y panel de 320 px. Desde 861 px hay dos columnas; por debajo, información y acciones se apilan. El título puede crecer sin solaparse con los metadatos. Se usan tamaños y espaciados de la referencia, con objetivos táctiles accesibles.

El modelo actual no dispone de banner, ponentes ni destacados estructurados: se mantiene una ilustración abstracta, el estado «No speakers listed yet» y se omiten destacados inventados. La agenda solo muestra líneas persistidas o su estado vacío. El precio ausente es «Price TBC», nunca Free por defecto. Se muestra la capacidad publicada, sin calcular asistentes, plazas disponibles ni barra de ocupación. Las fechas y la ubicación comparten la presentación UTC de E02; país/ciudad/idioma solo se consultan cuando la activación de E02 lo permite.

El organizador utiliza la entidad y el logo/fallback del centro, con enlace público. El centro propietario conserva un enlace a su gestión existente. Los enlaces antiguos `/academy/<evento>` redirigen al detalle canónico de Events; los cursos conservan su página. El detalle solo admite `sector_event` publicado, incluso para su propietario; curso, borrador, retirado o inexistente muestran indisponibilidad. Un error de lectura muestra reintento y retorno, sin tratarlo como ausencia.

## Acciones y continuidad

- Guardar y retirar guardado funcionan como un control reversible, muestran estado de guardado y se mantienen al recargar. No se alteran otros tipos de guardado.
- Express interest abre un diálogo con nota opcional de hasta 1.000 caracteres. El interés persiste por cuenta; Interested permite retirarlo con confirmación visual. Se explica que retirarlo no cancela una inscripción externa.
- Interés **no confirma inscripción, asistencia, plaza ni pago**. Cuando existe una URL válida de registro, se ofrece «Register on organizer’s site» por separado y el interés sigue disponible. Solo se admiten URL HTTP(S) sin credenciales, con apertura segura en otra pestaña.
- Los errores de red/respuesta dejan el estado anterior, liberan el bloqueo y permiten reintentar. La nota no se pierde. Los botones evitan doble envío; el diálogo contiene el foco, admite Escape, bloquea el desplazamiento de fondo y devuelve el foco al cerrar. El refresco del servidor actualiza estados sin remontar innecesariamente los controles.
- Back to Events conserva los filtros, vista, mes y página de E02 mediante el retorno validado. Las llamadas a iniciar sesión conservan el detalle como destino.
- La pestaña privada Events usa las mismas filas guardadas/intereses, y refleja las altas/bajas. Se conservan cursos, empleos y elementos de otras cuentas. El cierre integrado completo de perfil/Events corresponde a E05.

No se añade el Share event simulado del prototipo ni se envían mensajes de prueba a otras personas. Las inscripciones y el recuento de asistentes necesitan un modelo propio y quedan fuera de E03.

## Datos y permisos

No requiere nueva migración: usa `saved_items`, `course_event_interests`, sus índices únicos y RLS existentes. El servidor valida UUID, sesión, cuenta activa, onboarding completo y rol profesional/empresa/centro antes de actuar. `X-Weldoo-Viewer` en el detalle detecta cambios de sesión y pide recargar en lugar de escribir para la nueva cuenta desde una pantalla obsoleta.

Las altas exigen un objetivo publicado y quedan sujetas a RLS en el momento de escribir; una retirada entre lectura e inserción falla de forma recuperable. Las bajas siempre filtran el usuario de la sesión, tipo y objetivo y permiten limpiar elementos propios ya retirados. El cuerpo de interés es estricto: no acepta IDs de terceros, campos extra, nota no textual ni truncado silencioso.

La unicidad hace idempotentes los reintentos simultáneos. Solo la primera inserción de interés emite la notificación interna existente; duplicados no cambian la nota ni duplican avisos. Retirar y expresar de nuevo crea un interés nuevo. La marca de archivo de un lead del organizador mantiene su significado existente.

Las reglas de cuenta activa/onboarding se comprueban en estos endpoints; las políticas RLS históricas no incorporan esa condición y no se atribuye tal protección a la base de datos. E03 no amplía quién crea o publica eventos. Los botones y endpoints compartidos de Academy reciben el mismo manejo de interés, errores y guardado; no se reconstruye su página en esta entrega.

## Verificación local

- `scripts/test-v21-event-detail-actions-sql.cjs`: handlers reales y PostgreSQL/RLS; tres roles, guardar/desguardar, retirar/repetir interés, concurrencia, nota original conservada, notificación única, propietario sin autoaviso, persistencia en Events del perfil y preservación de datos de terceros y guardados de empleos/cursos.
- Invitado, cuenta inactiva/incompleta, sesión cambiada, ID malformado/inexistente, objetivo retirado incluso propio, cuerpos inválidos y fallos de lectura/escritura. Retirada entre comprobación e inserción devuelve conflicto; RLS impide insertar sobre retirados o identidades ajenas. Limpieza propia de retirados y bajas repetidas correctas.
- Estados privados desconocidos se distinguen de false; precio/agenda/capacidad reales, enlaces seguros, metadatos y errores de detalle correctos. Regresión E01 sin 0022, E02 con 1.205 resultados y pestañas privadas del perfil: correctas.
- Navegador: guardar/desguardar y expresar/retirar interés, recarga, retorno al calendario filtrado, error/reintento de guardado, error de interés conservando nota, estado privado no disponible, evento retirado, error general, visitante, empresa y centro propietario. No se abren enlaces externos de inscripción ni se prueba una inscripción inexistente.
- Anchuras 320, 390, 600, 768, 860, 861 y 1.280 px: sin desbordamiento horizontal, incluidos título, ubicación y organizador largos. Diálogo móvil, enfoque inicial, Tab, Escape y retorno de foco comprobados.
- Se corrigieron claves React duplicadas detectadas durante la revisión inicial y la pérdida de foco por remontaje después de un cambio de estado. La comprobación final usa una pestaña nueva y datos temporales restaurados.
- Lint, tipos y compilación de producción correctos; ninguna ruta de muestra se incluye en el build principal.

Estas pruebas no certifican PostgREST remoto, notificaciones reales, un teléfono físico ni rendimiento con carga. El entorno principal mantiene E02 desactivada hasta migración/preflight/activación propios; los nuevos campos opcionales no se consultan allí. El candidato de deploy congelado en N02 debe regenerarse antes de cualquier publicación.

## Validación del usuario

Previsualización aislada: http://127.0.0.1:3161/events/44000000-0000-4000-8000-000000000002

1. Revisar el detalle en escritorio y móvil: agenda, precio, capacidad, organizador y estados vacíos.
2. Guardar/retirar guardado y expresar/retirar interés; recargar y comprobar la pestaña Events del perfil.
3. Abrir un detalle desde el calendario filtrado y volver manteniendo la selección.
4. Validar E03 antes de continuar con E04.

La barra de muestra cambia cuentas/errores y restaura datos únicamente en esta copia temporal. Evidencias y scripts de preparación: `../.tmp/reviews/2026-10-17-v21-e03/`; capturas `weldoo-v21-e03-*.png` en el directorio de evidencias de esta conversación.
