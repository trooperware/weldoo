# V21 N06 — Ajuste visual de People al prototipo v21

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario autorizó continuar con N07 en local. N06 es una unidad nueva derivada de la revisión de diseño, autorizada por el usuario el 17 de octubre de 2026. Su nombre no figura literalmente en el changelog. No se ha hecho deploy, commit, push ni aplicado SQL remoto.

## Alcance y referencia

Se corrige la composición de People detectada en la [revisión de diseño](review-v21-network-people-design.md). El changelog pide People con tarjetas y CTA Message dentro del perfil propio. Su apariencia procede del HTML v21, `switchProfileTab`, líneas 12154–12168, y de `.person-card`, `.p-cover`, `.p-av`, `.p-body` y `.p-conn-btn`.

Se conservan las decisiones funcionales de N04: solo conexiones aceptadas y activas, paginación de 20, URLs públicas de entidad, ID de cuenta para Message y retirada con confirmación. La condición demo `mutual > 0` y el límite de 12 del prototipo no sustituyen la autorización real.

## Resultado

- People muestra una cuadrícula directa bajo las pestañas. Se retiran el encabezado adicional People/Browse Network y la tarjeta contenedora Your connections cuando hay resultados. Se mantiene un título accesible sin duplicarlo visualmente.
- Cada tarjeta incorpora portada de 60 px, avatar de 80 px superpuesto, nombre y textos centrados y Message a toda la anchura. Los botones quedan alineados aunque varíe la longitud del contenido.
- La cuadrícula usa dos columnas hasta 960 px y cuatro desde 961 px. En móvil se aplican separación y radio de 8 px; por encima de 600 px, 16 px.
- Se cargan las portadas ya existentes de profesional, empresa y centro. Las organizaciones usan la portada de su entidad, no una portada distinta del propietario. Imágenes ausentes o fallidas conservan degradado e iniciales.
- Toda la tarjeta con perfil disponible enlaza al destino correcto. Message y retirada son controles independientes, accesibles con teclado y sin enlaces anidados.
- La retirada queda como icono secundario en la portada, con nombre accesible, indicación al pasar el puntero y confirmación Weldoo. No se elimina una conexión al pulsar directamente el icono.
- El vacío de People mantiene explicación y enlace a Network; las páginas sin resultados conservan su recuperación y paginación.

Se mantienen controles de 44 px para interacción, frente a los 36 px del botón del HTML. La ubicación del miembro se conserva como dato real; no se inventa una empresa o un empleo para reproducir el texto demo. La acción de retirada es funcionalidad de N04 que se conserva como adaptación al diseño.

## Implementación y permisos

Nuevo componente `PeopleConnectionCard`, utilizado únicamente en People. `ProfileMessageButton` acepta anchura completa de forma opcional; sus demás usos mantienen el comportamiento anterior. `RemoveConnectionButton` acepta presentación compacta conservando el diálogo y el endpoint existentes.

La fuente compartida de identidades incorpora `cover_url`, un campo del esquema inicial. No se añade migración, tabla, política, configuración ni operación de escritura. People sigue protegido por el propietario autenticado y por RLS. Las consultas de nombre/avatar/entidad conservan su tratamiento de cuentas no disponibles o entidades ambiguas.

Los filtros, cuadrícula y CTA de Network, la identidad en contactos en común y el menú de Perfil quedan para sus siguientes revisiones. N06 no los da por corregidos ni inicia Events.

## Comprobaciones

Resultados locales correctos:

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-profile-tabs.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-integrated-sql.cjs
node scripts/test-v21-profile-tab-pages.cjs
node scripts/test-v21-profile-integrated-pages.cjs
npm run lint
npm run build
```

La regresión de pestañas comprueba además las portadas de profesional, empresa y centro y distingue la portada de la entidad de la del propietario. Se mantienen los negativos de acceso ajeno/visitante/inactivo, estados de conexión, enlaces de entidad, paginación y errores recuperables. La regresión integrada ejecuta las transiciones y permisos de mensajes reales sobre PostgreSQL temporal. Pasan los 120 casos integrados de páginas de Perfil y los casos de pestañas propias/ajenas.

Revisión de navegador en la copia local con datos de muestra:

- Profesional, empresa y centro acceden a People propio; visitante conserva el perfil público sin People privado.
- Paginación de 20 y 4 tarjetas, cancelación de retirada sin perder la conexión y Message de empresa recuperando la conversación existente. No se envía ningún mensaje en la revisión visual.
- Portadas/avatares cargados, ausencia de imagen, error de imagen y nombres, titulares y ubicaciones largos. Las imágenes de prueba se generan únicamente en la base temporal.
- Teclado: perfil → Message → retirada, con foco independiente; confirmación conserva Keep connection.
- Anchuras CSS 320, 390, 768, 960, 961 y 1024 px sin desbordamiento horizontal. Avatar de 80 px en todas; Message mide lo mismo que el ancho interior disponible de su tarjeta.

| Anchura | Columnas | Separación | Radio |
|---|---|---|---|
| 320/390 px | 2 | 8 px | 8 px |
| 768/960 px | 2 | 16 px | 16 px |
| 961/1024 px | 4 | 16 px | 16 px |

El build de producción no incluye rutas `/review`. La muestra no contiene archivos `.env` privados. `.env.local` y las activaciones remotas siguen sin modificarse. La revisión temporal no es Supabase/PostgREST y no valida guardado remoto, realtime ni un teléfono físico.

El navegador sigue bloqueando la referencia `file://`; se implementa conforme al HTML/CSS y al changelog leídos, con capturas nuevas de la aplicación. No se afirma una comparación de dos capturas renderizadas del prototipo y la aplicación.

## Validación del usuario

Abrir [People N06, segunda página](http://127.0.0.1:3143/professionals/11000000-0000-4000-8000-000000000001?tab=people&peoplePage=2). La muestra reúne texto largo, portada real de prueba, avatar y alternativa ante una imagen fallida. La barra indica N06 local preview. La vista anterior N05 se conserva para comparar.

Comprobar la composición de las cuatro tarjetas, reducir a móvil, abrir el perfil desde una tarjeta y usar Message de la empresa. El icono de retirada debe abrir la confirmación; Keep connection debe conservarla. El selector permite revisar empresa y centro con sus perfiles propios.

- [People en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n06-people-desktop.png).
- [People en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n06-people-mobile.png).

La copia está en `/private/tmp/weldoo-n06-review`; PostgreSQL temporal usa 3142 y la aplicación aislada 3143. Los scripts de preparación y las mediciones se conservan fuera de la raíz Git en `../.tmp/reviews/2026-10-17-v21-n06/`.

El usuario validó N06 y autorizó N07 para unificar la identidad de empresas y centros en contactos en común. N02 y N05 conservan su validación formal pendiente; las migraciones remotas anteriores y la preparación de un nuevo paquete de deploy siguen separadas.
