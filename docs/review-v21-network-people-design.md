# Revisión de diseño y funciones de Network y People frente a v21

**Actualización N11:** los cinco hallazgos de esta revisión están corregidos en N06–N10 y esas unidades han sido validadas por el usuario. La [revisión final conjunta N11](task-v21-n11-network-people-final-review.md) no detecta incidencias nuevas dentro de su alcance y fue validada por el usuario. El menú My Activity se completa en [B03 local](task-v21-b03-my-activity-menu-validation.md), validada por el usuario. La validación remota sigue pendiente. El texto original siguiente se conserva como registro histórico, no como descripción actual de los cinco defectos.

La integración de Network y People funciona en las pruebas locales, pero **no debe darse por cerrada su equivalencia visual con v21**. People conserva una composición distinta; la adaptación de la cuadrícula y de los filtros también difiere. Se detecta además una incoherencia de nombres de organizaciones en los contactos en común.

Alcance: N01–N05 y los puntos de Perfil y navegación del changelog que afectan a People. No se han modificado componentes, políticas, datos compartidos ni migraciones durante esta revisión. No se ha desplegado.

Seguimiento: el usuario autorizó corregir el diseño de People mediante **N06 — Ajuste visual de People al prototipo v21**. [La implementación local de N06](task-v21-n06-people-visual-validation.md) fue validada por el usuario el 17 de octubre de 2026. La identidad de organizaciones del punto 3 se ha corregido en [N07](task-v21-n07-mutual-identity-validation.md), validada por el usuario el 17 de octubre de 2026. La cuadrícula del punto 2 está corregida en [N08](task-v21-n08-network-responsive-validation.md), validada por el usuario el 17 de octubre de 2026. La composición y el estado activo de filtros del punto 4 se han corregido en [N09](task-v21-n09-network-filter-design-validation.md), validada por el usuario el 17 de octubre de 2026. El ancho de Message del punto 5 está corregido en [N10](task-v21-n10-network-message-width-validation.md), validada por el usuario el 17 de octubre de 2026. Los hallazgos originales siguientes se conservan como registro; los demás ajustes siguen pendientes.

## Referencias y alcance de la comparación

- [Changelog v21](../../prototype/weldoov21/weldoo-v21-changelog.docx), «Changes since v19 · 29 September 2026». Se ha leído completo. Describe principalmente la reorganización de Perfil; el rediseño de Network figura como referencia de v19. No se atribuyen al documento requisitos de cuadrícula que solo aparecen en el HTML.
- [Prototipo v21](../../prototype/weldoov21/weldoo-v21.html): HTML, CSS y funciones de Network, People, filtros y contactos en común. Se han leído como referencia, sin ejecutar instrucciones del documento ni trasladar datos demo a Weldoo.
- [Vista local aislada N05](http://127.0.0.1:3141/network): navegación y capturas actuales. Los 32 archivos comparados de Network, endpoints de conexiones/mensajes, People y resolución de destinatarios coinciden con las fuentes actuales. La copia adapta el transporte hacia PostgreSQL temporal y el espacio de su barra de revisión.

El navegador de revisión rechaza observar URLs `file://`. Por tanto, **la referencia visual del prototipo procede de su código y no de una captura renderizada nueva del prototipo**. Las capturas de la aplicación sí son actuales. La comparación completa de ambas pantallas renderizadas queda pendiente de una URL HTTP/HTTPS del prototipo.

## Diferencias que corregir o acordar

### 1 People conserva una composición diferente

Prioridad alta para cerrar el diseño. El changelog exige People con tarjetas y CTA Message. El HTML de `switchProfileTab`, líneas 12154–12168, reutiliza `.person-card`: portada, avatar de 80 px, contenido centrado y botón Message a toda la anchura.

La aplicación usa tarjetas compactas de dos columnas en escritorio, avatar lateral de 44 px, sin portada y dentro de otra tarjeta «Your connections». Añade los títulos People y Your connections y un acceso Browse Network. La diferencia es de estructura, no un ajuste menor de espaciado.

Fuente: [own-profile-tab-content.tsx](../src/components/profile/own-profile-tab-content.tsx:46). La fuente de People tampoco carga portada actualmente; adaptar la presentación requiere llevar ese dato al componente, con su alternativa cuando no exista imagen.

Propuesta: acercar la tarjeta de People a la de Network, conservando las conexiones aceptadas, enlaces de entidad, Message, paginación y retirada confirmada.

![People actual en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-people-desktop.png)

### 2 La cuadrícula responsive de Network no coincide

Prioridad media. El CSS del prototipo define cuatro columnas y cambia a dos por debajo de 960 px. La aplicación cambia entre una, dos, tres y cuatro columnas con otros umbrales.

| Anchura CSS | Columnas según CSS del prototipo | Columnas medidas en la aplicación |
|---|---|---|
| 320 px | 2 | 1 |
| 390 px | 2 | 2 |
| 768 px | 2 | 3 |
| 1024 px | 4 | 3 |

En móvil, el prototipo especifica radio de 8 px y separación de 8 px; se miden 16 px y 12 px en la aplicación a 320/390 px. No se detecta desbordamiento horizontal en las cuatro anchuras medidas. Estas diferencias afectan a la densidad y fidelidad, aunque la cuadrícula siga siendo utilizable.

Fuentes: HTML líneas 1181, 3154–3176; [network-directory.tsx](../src/components/network/network-directory.tsx:104) y [network-card.tsx](../src/components/network/network-card.tsx:14).

Propuesta: ajustar los umbrales y la composición móvil al prototipo, o registrar expresamente las adaptaciones que se prefiera conservar. Revisar textos y controles al reducir anchuras.

### 3 Las organizaciones cambian de nombre entre pantallas

Prioridad media, coherencia funcional. En People, perfil público y Message se muestra «Sample Welding Company»; en el diálogo de contactos en común aparece «Company Account», con enlace al mismo perfil de empresa. El centro presenta la misma diferencia: «Sample Training Centre» frente a «School Account».

La RPC de contactos en común devuelve `profiles.display_name` y `profiles.avatar_url`, mientras que People resuelve nombre e imagen de la organización. El enlace de entidad es correcto; el cambio de identidad visible puede hacer pensar que se trata de otra persona u organización.

Fuente: [0019_network_mutual_connections.sql](../src/db/migrations/0019_network_mutual_connections.sql:59), frente a [accepted-members.ts](../src/lib/network/accepted-members.ts:12).

Propuesta: compartir el criterio de identidad de empresas y centros entre estas superficies, con una alternativa explícita cuando falte la entidad o sea ambigua. Mantener el ID de cuenta para autorizar relaciones y mensajes. No se ha cambiado SQL en esta revisión.

### 4 El filtro avanzado tiene otra composición y pierde el color de estado activo

Prioridad media. El prototipo define un modal de hasta 680 px, grupos visibles y opciones en tres columnas. La aplicación usa el diálogo compartido de hasta 560 px, categorías plegables y dos columnas, precedidas de ubicación, disponibilidad y experiencia. Los campos anteriores y los valores personalizados son funcionalidad conservada; la disposición visual difiere.

También se confirma que, después de aplicar Welder, aparece el contador «1», pero el botón Advanced filter vuelve al fondo blanco. En el prototipo, `updateAdvBadge` mantiene el botón índigo mientras haya filtros activos. La selección sí se conserva tras recargar y filtra correctamente a Blair.

Fuentes: HTML líneas 434–449, 4964–5005 y 5055–5068; [network-filter-dialog.tsx](../src/components/network/network-filter-dialog.tsx:53), [feed-dialog.tsx](../src/components/feed/feed-dialog.tsx:56) y [network-directory.tsx](../src/components/network/network-directory.tsx:72).

Propuesta: revisar anchura, grupos y columnas sin alterar la combinación OR/AND ni los filtros existentes; vincular la presentación activa al número de filtros aplicados.

### 5 Los botones conectados no mantienen el ancho de las tarjetas

Prioridad baja. Connect ocupa toda la anchura de su tarjeta; Message se ajusta a su contenido. El prototipo usa `.p-conn-btn` al 100 % tanto en Network como en People. La altura de 44 px de la aplicación es una adaptación para interacción y no requiere reducirse a los 36 px del HTML.

Fuentes: [network-card.tsx](../src/components/network/network-card.tsx:55) y [profile-message-button.tsx](../src/components/messages/profile-message-button.tsx:9).

Propuesta: permitir que Message ocupe el ancho disponible cuando se muestra en una tarjeta, conservando su presentación adecuada en la cabecera del perfil.

## Contraste específico con el changelog

| Cambio documentado | Resultado |
|---|---|
| About, People, Jobs, Events y Courses dentro de la cabecera | Presente. Se ha comprobado en profesional y empresa; el componente compartido mantiene el borde inferior índigo de la selección. |
| Retirar Activity como pestaña | Cumplido. No existe entre las cinco pestañas. |
| Ocultar las estadísticas propias y separar el contenido con 18 px | Implementado en las páginas propias y sus contenedores. El perfil propio revisado no muestra el bloque de estadísticas. |
| People con Message | Funcionalidad presente; composición pendiente, según el punto 1. |
| Tipos de negocio junto a situación, de solo lectura | Comprobado en la cabecera propia de empresa: Hiring y Service Provider juntos. P03 documenta que editar situación abre el formulario y guarda explícitamente, en lugar de reproducir el guardado demo del desplegable. |
| Jobs, Events y Courses sin repetir sidebar/resumen del perfil | Las pestañas usan el contenido propio compartido bajo la cabecera, sin inyectar páginas completas. La revisión funcional completa de esas áreas sigue en sus unidades; esta comprobación no valida Events ni Academy en su conjunto. |
| My Activity debajo de My profile; retirar My Jobs/My Events/My Courses del menú | Pendiente planificado en B02. El menú de empresa aún muestra My Jobs y no ofrece My Activity. No equivale al menú final del changelog; conservarlo temporalmente estaba documentado para no perder destinos existentes. |

El límite demo de 12 tarjetas y la regla `mutual > 0` del changelog no se trasladan literalmente: la aplicación lista conexiones aceptadas activas y pagina de 20 en 20. Tener contactos en común no autoriza Message. Es una adaptación de datos y permisos deliberada, no una función ausente. Asimismo, Network ofrece Message para una conexión aceptada en lugar del Connected del HTML, conforme a la continuidad acordada en N04. La diferencia de anchura del botón es independiente de esa decisión funcional.

## Funciones comprobadas y límites

En esta revisión se han comprobado al navegador la selección y recarga de Welder, los 23 contactos compartidos en páginas de 20 y 3, People, la identidad pública de empresa y la apertura de su conversación existente desde Message. No se ha enviado ningún mensaje desde el navegador. Se han medido las cuatro anchuras indicadas y se ha restaurado el tamaño normal al terminar.

Se ha vuelto a ejecutar `scripts/test-v21-network-integrated-sql.cjs`: pasan para profesional, empresa y centro las transiciones cancelar/rechazar/aceptar, privacidad de People, elegibilidad de destinatarios, apertura sin creación, bloqueo tras retirada y reutilización del historial tras reconectar. También pasan visitante y contactos en común activados/desactivados. Las escrituras de esa prueba usan PostgreSQL temporal; no Supabase compartido.

La vista N05 tiene las funciones nuevas activadas sobre muestras. La aplicación con datos actuales de 3133 conserva las activaciones pendientes. Siguen siendo necesarios los controles y migraciones de destino documentados en [N05](task-v21-n05-network-people-integrated-validation.md); esta revisión no valida permisos reales de Supabase, realtime ni persistencia remota.

## Orden propuesto de corrección

1. Composición de People, incluyendo los datos de portada y la coherencia de su tarjeta con Network.
2. Identidad de organizaciones en contactos en común.
3. Cuadrícula y detalles móviles de Network.
4. Composición y estado activo de filtros; anchura de Message en tarjetas.

La limpieza definitiva del menú continúa ligada a My Activity y los destinos por rol. No se han iniciado estas correcciones ni Events. Las validaciones funcionales previas del usuario se conservan; los hallazgos añaden trabajo de fidelidad visual y coherencia a revisar antes de dar por equivalente la entrega a v21.

## Evidencias adicionales

- [Network a 320 px](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-network-320.png).
- [Network a 768 px](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-network-768.png).
- [Filtros actuales](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-filters-desktop.png).
- [Nombre de la cuenta en contactos en común](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-mutual-identity.png).
- [Situación y tipos de negocio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-company-header.png).
- [Menú actual de empresa](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-audit-profile-menu.png).
