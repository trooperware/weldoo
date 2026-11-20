# V21 P01 Cabecera y About de Perfil

Fecha: 4 de octubre de 2026. Implementación y revisión local completadas. Persistencia con cuentas reales de empresa y centro pendiente. Sin despliegue.

Esta unidad adapta la cabecera y About de los perfiles profesional, empresa y centro sobre sus campos existentes. Las referencias HTML y changelog v21 se usan como evidencia de diseño; no autorizan cambios en cuentas o datos compartidos.

## Cambios visibles

- Composición compartida de 780 px con márgenes interiores, portada de 160 px, avatar/logo de 88 px, tipografía y espaciado de tarjetas ajustados a v21. Profesional conserva avatar circular; empresa y centro, logo cuadrado.
- About pasa a una tarjeta independiente y conserva saltos de línea. Una descripción vacía, nula o compuesta solo por espacios muestra «No description added yet.».
- Edit About aparece únicamente para el propietario y abre el campo existente: `/profile/edit#bio`, `/company/edit#description` o `/training-provider/edit#description`. Se añade margen de desplazamiento a esos tres campos para que la cabecera fija no los tape al llegar. Se conservan edición general, importación de LinkedIn, conexión y mensajes con las condiciones actuales del servidor.
- Sector, tamaño, web y contacto de empresa, y web, contacto y tipos de formación de centro se reúnen dentro de About. Los detalles técnicos del profesional continúan en su sección existente.
- Website en la cabecera abre la URL guardada cuando usa HTTP/HTTPS. Los enlaces de contacto existentes se conservan.
- Las imágenes fallidas dejan paso a iniciales o al fondo de portada. Nombres, ubicaciones, etiquetas y valores largos se ajustan al ancho disponible. Las estadísticas usan dos columnas en móvil y tres/cuatro en escritorio.
- Se retira la marca de verificación incondicional, que no tenía respaldo en datos. También se retiran los bloques estáticos que afirmaban que no había publicaciones, ofertas o cursos y que sus funciones aún no estaban implementadas, sin consultar esos datos.

No se añaden catálogos, campos, migraciones, pestañas personales ni un feed de perfil. Las estadísticas propias permanecen hasta P04, cuando tendrán sustituto funcional. Las métricas desconocidas siguen mostrando un guion.

## Entorno y alcance de las pruebas

Aplicación Next.js con la configuración Supabase existente. Demo User se utilizó solo para leer su perfil y abrir edición, sin guardar cambios.

Para la matriz de roles se generaron rutas temporales a partir de los cuerpos de las tres páginas públicas, sustituyendo los proveedores de identidad y datos por registros sintéticos. Los componentes compartidos y las condiciones de propietario y conexión fueron los de la aplicación. Empresa y centro utilizaron un ID de entidad distinto del perfil propietario.

Los formularios reales se ejercitaron a través de un proxy local que interceptaba las escrituras `/api/` y guardaba únicamente en un archivo temporal. El resto de escrituras de API quedaba bloqueado. No se seleccionaron archivos para subir a Storage, porque su acceso directo no lo intercepta ese proxy. Esta revisión acredita comportamiento local de la interfaz; no sustituye sesiones reales ni políticas RLS.

## Resultados

| Comprobación | Resultado y alcance |
|---|---|
| Tres tipos de perfil × propietario, conexión aceptada, otro usuario y visitante × escritorio/móvil | 24 casos locales: una tarjeta About, edición solo para propietario, Message solo con conexión aceptada, Connect para otro usuario sin conexión y ningún control propio para visitante. Sin desbordamiento horizontal. |
| Textos próximos a los límites de los campos a 390, 768 y 1440 px | Nueve casos locales sin elementos fuera del ancho disponible ni recortes internos de cabecera tras la corrección. Se reprodujeron y corrigieron etiquetas recortadas y columnas de estadísticas demasiado anchas. |
| Bio y descripción vacías | Comprobados espacios, cadena vacía y null en las tres variantes. Estado vacío correcto. |
| Portada y avatar/logo | Ausencia de imágenes y URLs fallidas ejercitadas en la revisión local; se comprobó la sustitución por fondo e iniciales tras el error. Imágenes válidas cargadas para los tres tipos, sin desbordamiento. No se subieron medios. |
| Guardado con formularios reales y API aislada | Profesional: fallo 503 conserva el texto; reintento exitoso y enlace público muestran el About guardado. Empresa y centro: guardar y abrir perfil público muestra la descripción actualizada. Saltos de línea conservados. |
| Handlers reales con cliente de datos simulado | Los tres rechazan sin sesión con 401 y rol incorrecto con 403 sin escribir; guardan texto normalizado y toman la identidad autenticada, ignorando IDs enviados por el formulario. Empresa/centro resuelven la URL por ID de entidad y filtran su propietario. |
| Cuenta Demo User con compilación final local | Escritorio 1440 × 1000 y móvil 390 × 844 sin desbordamiento. Edit About abre `/profile/edit#bio`, enfoca Bio y muestra el valor guardado; View public profile regresa al perfil. Ningún guardado ni error de consola. |

Comprobaciones finales: `npm run lint`, `npm run build` y `git diff --check` correctos. El build final excluye las rutas y la imagen temporal de revisión. Se cerraron las pestañas creadas para esta unidad, se restauró el tamaño del navegador y se detuvieron los servidores locales.

## Límites y seguimiento

Antes de despliegue queda comprobar guardado y recarga contra la base de datos con cuentas reales de cada rol, propiedad de empresa/centro, cambios de medios contra Storage y teléfono físico. Las pruebas con dependencias simuladas no acreditan persistencia remota ni RLS.

El seguimiento pendiente de H08 permanece vigente: roles reales, contadores entre usuarios y publicación de fotos en un entorno autorizado. P02 abordará roles, competencias y estado profesional; P03, campos de negocio; P04, pestañas propias y retirada de estadísticas propias.

## Evidencia visual

Las dos capturas finales usan la compilación en modo producción servida únicamente en local. La etiqueta production no indica un despliegue.

- [Perfil de Demo User en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p01-profile-desktop-final.png).
- [Perfil de Demo User en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p01-profile-mobile-final.png).
- [Campo Bio al abrir Edit About](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p01-edit-about-mobile-final.png).
- [Profesional con imágenes y About guardado en datos locales](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p01-professional-owner-mobile.png).
- [Empresa conectada con imágenes y datos locales](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p01-company-connected-mobile.png).
- [Centro propio con imágenes y About guardado en datos locales](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p01-training-owner-mobile.png).

Siguiente unidad: **V21 P02 Roles, competencias y estado profesional**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
