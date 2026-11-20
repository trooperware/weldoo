# V21 P03 Empresa y centro: situación y tipos de negocio

Estado: **implementado y revisado localmente; migración y activación en Supabase pendientes**. Revisión del 4 de octubre de 2026. Siguiente unidad: P04, pestañas del perfil propio.

## Alcance y decisiones

La referencia es el [prototipo v21](../../prototype/weldoov21/weldoo-v21.html) y su [changelog](../../prototype/weldoov21/weldoo-v21-changelog.docx). Ambos se usan como material de diseño; sus datos demo, instrucciones internas y cambios mediante DOM no se ejecutan en la aplicación.

El editor de organización del prototipo comparte las opciones de negocio entre empresa y centro. Se conserva ese catálogo: **Manufacturer / Producer**, **Distributor / Wholesaler** y **Service Provider**, con selección múltiple opcional. Se guardan IDs estables, separados de las etiquetas visibles.

Empresa y centro disponen de **No status / Hiring**. No reciben Open to work ni los estados de disponibilidad profesional. Hiring es una declaración del propietario: no se deduce de ofertas publicadas ni crea una oferta de trabajo. No se infieren tipos de negocio a partir del sector, tamaño o cursos existentes.

Los chips aparecen en la cabecera, junto a la situación. Solo el propietario tiene un enlace de situación que abre la sección correspondiente del editor; el cambio se confirma con el guardado del formulario completo. La cabecera pública presenta datos de solo lectura. Se mantiene la edición existente, con un selector nativo de situación, en lugar de guardar automáticamente desde el desplegable demo del HTML.

Se conservan sector y tamaño en empresas y tipos de formación en centros. Los tipos de formación se editan como valores seleccionables y personalizados, enviados en una lista JSON, para recuperar exactamente un valor antiguo que contiene una coma. El servidor sigue aceptando el formato anterior separado por comas.

## Implementación

- Catálogo compartido en `src/lib/constants/organisation-profile.ts`, validación de IDs únicos y situación en `src/lib/validators/organisation-profile.ts`.
- Editor compartido `OrganisationDetailsEditor` y presentación `OrganisationProfileBadges`; selecciones conservadas ante un fallo de guardado.
- Formularios, páginas de edición, páginas públicas y endpoints de empresa/centro conectados a los nuevos campos. Una lectura fallida muestra el error de carga y evita ofrecer un editor vacío que pueda borrar datos.
- Migración aditiva `0018_organisation_status_business_types.sql`: `business_types=[]` y `current_status=none` por defecto, sin cambiar los valores antiguos ni los identificadores de entidad.
- Guardado mediante `save_organisation_profile_v21`: entidad y perfil base en una transacción, permisos de invocador y políticas RLS existentes. El tipo de cuenta debe coincidir con la entidad y estar activo. El propietario se obtiene de `auth.uid()`; IDs enviados por el cliente no se usan.
- El RPC mantiene el ID al editar y lo devuelve al crear. Serializa creaciones del mismo propietario mediante un bloqueo de transacción. Si existen varias entidades antiguas del mismo propietario, rechaza la operación en lugar de escoger una fila arbitraria.
- La migración amplía los límites del perfil base a los que ya aceptaban los formularios de organización: nombre de 160 caracteres y descripción de 4000. Antes el perfil base solo admitía 120/3000, lo que podía rechazar datos aceptados por el formulario. Los límites del formulario profesional se mantienen.
- Configuración privada de servidor `WELDOO_ORGANISATION_PROFILE_V21_ENABLED`, desactivada por defecto. Sin activarla, las consultas no solicitan columnas nuevas y los endpoints conservan el guardado anterior. Un editor obsoleto o una solicitud de campos nuevos con la configuración desactivada recibe 409 antes de escribir.

Los filtros y etiquetas de Network y las pestañas de gestión se completan en sus unidades posteriores. P03 no cambia permisos de empleo, cursos, eventos, mensajes o conexiones.

## Validación local

La prueba reproducible ejecuta los endpoints y esquemas reales contra PostgreSQL temporal mediante PGlite. Carga las migraciones 0001, 0002, 0017 y 0018; la identidad se proporciona mediante una función `auth.uid()` de prueba. No se aplica ninguna migración a Supabase.

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-organisation-profile.cjs
```

PGlite no se añadió a las dependencias de la aplicación.

| Comprobación | Resultado |
|---|---|
| Compatibilidad de datos | Sector, tamaño, oferta formativa e IDs existentes conservados. Valores nuevos inicialmente vacíos/sin situación. Compatibilidad de las migraciones P02 y P03 en la misma base temporal. |
| Validación | IDs desconocidos, repetidos, valores malformados, nulos y estados profesionales rechazados. Selección vacía y No status persistidos. Valores formativos con coma recuperados como un único valor. |
| API y autenticación | 401 sin sesión; 403 con profesional o tipo de organización incorrecto; 400 con datos inválidos; 409 con configuración desactivada/editor obsoleto. Ninguna escritura en esos casos. Respuesta de fallo sin éxito aparente. |
| Crear, editar y recargar | Una entidad propia creada, ID estable tras editar, URL pública de empresa/centro correcta, propietario autenticado conservado pese a IDs falsificados en el envío. |
| SQL y RLS | Anónimo, identidad ausente, cuenta inactiva y entidad de otro tipo rechazados por el RPC. Actualización directa de entidad ajena devuelve cero filas. Lectura pública mantiene la política existente de propietarios activos. |
| Atomicidad | Un fallo inducido en la actualización del perfil base revierte también el cambio de entidad. Omisión de campos nuevos en una llamada directa al RPC conserva sus valores guardados. |
| Límites reales | Nombre de 160 caracteres y descripción de 4000 guardados en entidad y perfil base para empresa y centro. |
| Entidades antiguas duplicadas | Rechazo seguro; no se modifica una entidad arbitraria. |
| Recorrido visual | Dos tipos y Hiring guardados en cada formulario, recarga recupera los campos y los valores antiguos. Error 503 en el formulario de empresa conserva selecciones; reintento guarda correctamente. |
| Vistas públicas | 16 casos: empresa/centro × propietario/conexión/otro/visitante × escritorio/móvil. Edición de perfil y situación solo propia; Message para conexión aceptada; Connect para otro usuario. Ningún campo editable en vista pública. |
| Adaptación móvil | Perfil público y editor de ambas entidades a anchos CSS comprobados de 390, 760 y 1440 px, sin desbordamiento ni controles fuera del ancho disponible. También se revisaron los perfiles a 325 y 1200 px. |

Las rutas temporales reutilizaron el cuerpo de las páginas y los componentes reales con proveedores de identidad/lectura aislados. Los guardados ejecutaron los endpoints, validadores y RPC reales contra PostgreSQL temporal. El proxy bloqueó el resto de escrituras. No se guardaron perfiles reales, subieron archivos, enviaron mensajes ni solicitudes de conexión.

Las pruebas anteriores de guardado de profesional, empresa y centro con configuración desactivada se repitieron con clientes aislados, conservando 401/403, los filtros por propietario, la normalización de texto y las URLs de entidad. Las pruebas de esquema/API P02 también pasan.

Comprobaciones finales: `npm run lint`, `npm run build`, la prueba reproducible P03 y `git diff --check` correctos. El build final no contiene rutas de revisión. Se retiraron las rutas temporales, se detuvieron los servidores, se cerró la pestaña creada y se restauró el tamaño del navegador.

## Activación en destino

1. Aplicar las migraciones existentes y 0018. Comprobar cuentas de prueba de empresa y centro, sus políticas RLS y las columnas nuevas antes de habilitar la interfaz.
2. Activar `WELDOO_ORGANISATION_PROFILE_V21_ENABLED=true` en el servidor. Esta variable es independiente de `WELDOO_PROFILE_SKILLS_V21_ENABLED` de P02.
3. Comprobar creación, edición, recarga, selección múltiple/vacía, situación y URLs públicas con cada tipo de cuenta. Si hay entidades duplicadas por propietario, resolverlas conservando sus referencias antes de editar.
4. Si se desactiva la interfaz, conservar las columnas nuevas: contienen declaraciones guardadas. No convertir sector, tamaño o tipos de formación en tipos de negocio.

No se ha modificado `.env.local`, activado un servicio remoto ni desplegado la aplicación. Quedan pendientes sesiones Supabase reales de empresa/centro, validación en destino y teléfono físico. Los pendientes de H08/P01 y activación P02 continúan en sus documentos.

## Evidencia visual

Capturas del servidor de desarrollo local con datos temporales, sin despliegue:

- [Empresa: situación y tipos junto al encabezado](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p03-company-desktop.png).
- [Centro: cabecera en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p03-provider-mobile.png).
- [Centro: editor móvil con selecciones recuperadas](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p03-provider-editor-mobile.png).
