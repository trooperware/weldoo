# V21 N01 Composición y tarjetas de Network

Estado: **implementada, revisada localmente y validada por el usuario** el 17 de octubre de 2026. El usuario autorizó continuar con N02, filtros técnicos. Se mantiene la ejecución de una unidad cada vez.

## Resultado y alcance

Network adopta la composición del [prototipo v21](../../prototype/weldoov21/weldoo-v21.html): barra lateral de perfil, resumen de invitaciones, tipos All/Professional/Company/School, búsqueda y tarjetas con portada y avatar. El HTML y el changelog se usan como referencias; sus instrucciones internas y datos demo no se ejecutan.

- Cuatro columnas en escritorio amplio, tres en tamaños intermedios y dos desde 380 px; una columna en pantallas más estrechas. Los botones de las tarjetas quedan alineados al pie y admiten textos largos.
- Portadas y avatares usan sus campos existentes. Una imagen ausente o fallida muestra el fondo alternativo o las iniciales. Se corrigió el componente de imagen compartido para detectar también fallos terminados antes de que React adjunte el manejador de error.
- Las tarjetas muestran etiquetas reales de especialidad, sector/tamaño u oferta formativa. Se retira el contador de etiquetas que usaba un icono de personas; no se inventan contactos en común. La disponibilidad profesional sigue siendo una declaración del miembro.
- El nombre de la barra lateral enlaza al perfil público usando la URL de entidad para empresa/centro. Se conservan Edit profile y Complete profile según onboarding. El visitante recibe una invitación a iniciar sesión, sin identidad ficticia.
- Invitaciones aparece antes de los controles del directorio. Se muestran hasta tres y Show all abre la gestión existente, incluso cuando solo hay una. En móvil las acciones disponen de su propia fila.
- Se conservan los estados y endpoints existentes de conexión. Las solicitudes recibidas siguen apareciendo en el directorio con sus controles; ya no se retiran después de paginar, evitando huecos y un total distinto del de la consulta.

N01 recupera los filtros existentes de ubicación, proceso, disponibilidad y experiencia dentro de Filters. **No incorpora los grupos técnicos nuevos de N02**, una fuente de contactos en común ni cambios de permisos de conexiones/mensajes. Empresa y centro usan las etiquetas existentes; no se solicitan columnas nuevas de P02/P03 para el directorio. No hay nueva migración.

## Búsqueda, paginación y errores

La búsqueda conserva tipo y filtros activos. Cambiar búsqueda, tipo o filtros vuelve a la primera página; Next/Previous conserva sus valores en URL. Los parámetros repetidos se descartan de forma segura y la selección de tipo se identifica con `aria-current`.

Se corrigen dos problemas previos en las consultas: el propietario se excluye **antes** del límite y del recuento, y los filtros profesionales se aplican antes de contar/limitar perfiles, conservando coincidencias antiguas. El orden por fecha e ID es estable tanto en cada fuente como al combinarlas. Se mantiene el tamaño de 12 perfiles y la combinación en servidor apropiada para el volumen MVP; no se añade una búsqueda o agregación nueva en base de datos.

Un fallo del directorio no se presenta como resultado vacío. Las lecturas de directorio e invitaciones se resuelven de forma independiente y ofrecen Retry. La URL y los filtros se conservan al reintentar. Se distinguen directorio vacío, búsqueda sin coincidencias y página fuera de rango, con acciones para recuperar la navegación.

## Validación

```sh
node scripts/test-v21-network-directory.cjs
```

El script ejecuta las consultas y la página reales con un cliente de lectura controlado. Comprueba:

- Tres páginas de 12/12/10 elementos, 34 IDs únicos, propietario excluido y recuento estable aun con fechas iguales.
- Coincidencias TIG antiguas, disponibilidad/experiencia, portadas y URLs distintas de entidad/cuenta para organizaciones.
- Estados accepted, pending_sent y pending_received; visitante sin controles de conexión.
- Fallos independientes de directorio/invitaciones, conservación de filtros y recuperación de parámetros repetidos.

Estas pruebas no evalúan PostgreSQL/RLS: no se modificaron políticas y la revisión con datos reales se limita a lecturas públicas. La validación entre cuentas autenticadas se mantiene para las unidades de conexiones y cierre integrado.

| Revisión en navegador | Resultado |
|---|---|
| Datos públicos reales | Directorio de Supabase, selección de los tres tipos, búsqueda que conserva todos los filtros, Clear filters y navegación a un perfil real correctos. |
| Paginación real | Next/Previous y dos páginas sin enlaces repetidos en el recorrido comprobado. |
| Adaptación pública | Anchos CSS 320, 390, 760, 1024 y 1440 px sin desbordamiento horizontal. |
| Componentes con datos aislados | 20 vistas: diez escenarios a 390/1440 px, incluyendo barra lateral de los tres roles, visitante, textos largos, imágenes fallidas, vacíos, errores y onboarding incompleto. La cabecera de esas rutas usa la sesión visitante; no son sesiones reales de organización. |
| Conexión | Modal Connect abierto y cancelado con datos aislados; no se envió la solicitud. Estados aceptado/enviado/recibido visibles. |
| Recuperación y teclado | Retry recupera tarjetas tras un fallo temporal conservando URL/búsqueda. Enter abre Filters; aplicar ubicación/proceso conserva el texto buscado. |

En total se comprobaron 26 vistas del directorio, además del recorrido específico de recuperación. No se detectaron errores de JavaScript ni desbordamientos en esos casos. El navegador de prueba bloqueó métodos distintos de GET/HEAD; no se intentaron escrituras. No se guardaron perfiles, enviaron invitaciones/mensajes ni alteró actividad compartida.

Lint, comprobación de tipos, build de producción y prueba N01 correctos. También pasan las pruebas de páginas P04/P05. Las rutas temporales se retiraron antes del build final. `.env.local`, migraciones y configuraciones remotas no se modificaron; no hubo commit ni deploy. La vista local de la aplicación se deja disponible para la revisión del usuario.

## Validación del usuario y siguiente unidad

1. Revisar la composición y las tarjetas en escritorio/móvil, incluyendo portada, avatar, nombre, descripción y etiquetas.
2. Probar los tipos de perfil, búsqueda, Filters, Clear filters y paginación. Abrir perfiles y volver al directorio.
3. Con la sesión habitual, comprobar identidad/enlace de la barra lateral y estados de conexión existentes. La activación pendiente de campos P02/P03 sigue registrada en [P05](task-v21-p05-profile-integrated-validation.md).

El usuario validó N01 y autorizó **N02 Filtros técnicos y recuperación**: grupos de rol, tipo de soldador, posiciones, materiales, inspección y procesos, compartiendo los catálogos de Perfil y respetando la disponibilidad de las migraciones.

## Evidencia visual

- [Network público en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n01-network-desktop.png).
- [Network público en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n01-network-mobile.png).
