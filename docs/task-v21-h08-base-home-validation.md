# V21 H08 — Revisión integrada de Base y Home

Fecha: 4 de octubre de 2026. Revisión local completada; validación con cuentas reales de empresa y centro pendiente. Sin despliegue.

## Alcance y entorno

Cierre local de B01, B02 y H01–H04. H05 (invitación), H06 (publicación de vídeo) y H07 (compartir/repost) permanecen como entregas separadas. Las referencias v21 se usan para comparar el producto, no como autorización para modificar cuentas o datos.

Aplicación Next.js con la configuración Supabase existente. No se modificaron variables privadas, migraciones, permisos, cuentas ni datos compartidos. La cuenta Demo User se utilizó para lectura de Home, perfil y destinos de navegación.

Para revisar los cuatro roles se generó una ruta temporal a partir del cuerpo actual de `src/app/page.tsx`, sustituyendo únicamente los proveedores de identidad y feed por datos sintéticos y añadiendo un botón de refresco. AppShell, menús y componentes de feed fueron los de la aplicación. Un proxy local interceptó todas las escrituras `/api/` y simuló contadores y errores. Este montaje verifica la interfaz por rol; no acredita sesiones reales de empresa/centro ni sus permisos de base de datos. La subida directa de fotos a Storage no fue activada: el proxy de `/api/` no la intercepta.

## Incidencias reproducidas y corregidas

1. **Mensajes después de refrescar.** Cambiar el contador del servidor de 3 a 7 y refrescar dejaba 3 en pantalla. El componente incorpora ahora los cambios de su contador inicial. Después de la corrección se verificó 7 → 11 mediante refresco, sin recargar el documento.
2. **Lectura de notificaciones fallida.** Un PATCH 503 quitaba el badge y desactivaba «Mark all as read» como si se hubiera guardado. Ahora se consulta el estado tras confirmar la escritura; el fallo mantiene los avisos y muestra un mensaje accesible. Se comprobaron 2 avisos conservados ante 503 y 2 → 0 al reintentar con 200, en escritorio/móvil según se detalla abajo.
3. **Identidad incompleta al entrar en edición.** La cuenta profesional perdía la barra inferior al pasar de Home a `/profile/edit`, porque la página entregaba solo email y rol a AppShell. La cabecera obtiene la identidad completa cuando falta el ID del perfil. La misma corrección cubre las páginas actuales de edición de empresa, centro y dashboard. Se comprobó el recorrido real Home → edición, identidad Demo User, destino público y recuperación de la barra móvil.

Los componentes de contadores tienen claves diferenciadas por cuenta. Las suscripciones reciben un identificador de instancia para evitar reutilizar un canal mientras termina su retirada; durante el cambio de claves se reprodujo ese conflicto en desarrollo y se corrigió. Las recargas posteriores y los recorridos de la cuenta demo no registraron errores de consola.

## Matriz de interfaz por rol

| Rol | Escritorio 1440 × 900 | Móvil 390 × 844 | Alcance de la evidencia |
|---|---|---|---|
| Profesional | Tarjeta, edición, publicación, perfil público y menú | Barra inferior, editor y menú lateral | Datos locales; adicionalmente Home y edición con Demo User real |
| Empresa | Perfil por ID de entidad, `/company/edit`, Company dashboard | Destino de entidad y Company dashboard en el menú | Identidad simulada; no se inició sesión como empresa |
| Centro | Perfil por ID de entidad, `/training-provider/edit`, Manage Academy e intereses | Los dos accesos de Academy y perfil de entidad | Identidad simulada; no se inició sesión como centro |
| Visitante | Join the feed, Sign in, sin editor ni controles propios | Sign in; sin barra privada ni menú de cuenta | Identidad simulada; permisos de consulta contrastados con pruebas de la consulta real |

Sin desbordamiento horizontal en las ocho combinaciones. También se revisaron 760, 768 y 1024 px: transición de barra móvil a navegación superior y cierre del menú al pasar a escritorio. Escape nativo devuelve el foco al botón en profesional y empresa; los accesos y el contenido del menú de centro se verificaron visualmente. La pulsación sintética de Escape de la herramienta no activa el comportamiento nativo del diálogo y no se usó como evidencia de fallo del producto.

## Flujos y comprobaciones

- **Feed integrado:** publicación de texto local, like, guardado, comentario y edición. Tras refrescar se conservaron texto editado, 1 like, estado Saved y 1 comentario. Todos los cambios permanecieron en el archivo de datos aislado.
- **Fotos:** se conserva la evidencia de selección, pasos, límites y cancelación de [H02](task-v21-h02-post-composer-validation.md). Se volvió a ejecutar el helper real con cliente Storage simulado: una subida parcial conserva el éxito, el reintento sube solo la foto fallida y mantiene el orden. No se realizó una nueva publicación de fotos en Supabase durante H08.
- **Reglas:** se volvió a ejecutar el esquema real de post: texto vacío/trim, 1000/1001 caracteres, 12/13 imágenes y URL inválida.
- **Permisos y autores:** se volvieron a ejecutar las consultas y handlers reales con dependencias simuladas: entidades empresa/centro con ID independiente del propietario; visitante sin interacción; DELETE sin sesión 401 y acciones de no propietario 403 sin escrituras.
- **Carga:** se volvieron a ejecutar consulta y handler reales: tres páginas, 13 posts únicos, orden fecha + ID, normalización de página y error de lectura. La recuperación de 503, fin de lista y conservación de contexto mantiene la evidencia interactiva de [H04](task-v21-h04-feed-loading-validation.md); no se atribuye a una nueva prueba en producción.
- **Cabecera parcial:** AppShell real con sesión simulada de los tres roles incorpora identidad, enlace público, contador y barra móvil; identidad completa y visitante no disparan otra lectura de sesión.
- **Navegación real:** desde la barra móvil se abrieron Network, Events, Jobs y Academy con indicador activo correcto y sin desbordamiento. Home y edición se comprobaron además con la sesión existente. En desarrollo el indicador de Next.js ocupa la esquina de Home de la barra móvil; se separó esa limitación del comportamiento de la aplicación.
- **Notificaciones:** error 503 ejercitado en escritorio y móvil; el badge mantiene 2, aparece el error y el botón permite reintentar. Éxito del reintento comprobado en móvil, badge 0 y botón desactivado. El contador accesible coincide con el badge.

Comprobaciones finales: `npm run lint`, `npm run build` y `git diff --check` correctos. El build final no contiene rutas temporales de revisión. Con `next start` en local se comprobó Academy → Home pulsando la barra móvil, Home activo, imágenes cargadas y Home → edición con navegación móvil conservada, sin errores de consola. No se desplegó esta compilación. Se retiraron las rutas temporales, se cerraron las pestañas y todos los servidores y se restauró el tamaño del navegador.

## Límites y seguimiento antes de despliegue

No se marca esta entrega como validación completa en producción. Queda pendiente: sesiones reales de empresa y centro, eventos de contadores entre dos usuarios, publicación de fotos contra Storage en un entorno de pruebas autorizado, y teléfono físico. La revisión local de roles no sustituye políticas RLS ni demuestra permisos de los destinos de gestión.

No hay migraciones nuevas en H08. La paginación conserva las limitaciones de actualización por posiciones documentadas en H04. Invitaciones siguen desactivadas, Video sigue marcado Preview y compartir/repost sigue pendiente.

## Evidencia visual

Las capturas finales de Home usan la compilación local en modo producción; la etiqueta production no indica un despliegue.

- [Home escritorio con cuenta demo](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-home-desktop-final.png).
- [Home móvil con cuenta demo](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-home-mobile-final.png).
- [Edición con navegación móvil conservada](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-edit-mobile-final.png).
- [Menú local de empresa en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-company-mobile-menu.png).
- [Menú local de centro en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-training_provider-desktop.png).
- [Error controlado de notificaciones](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-notifications-error-mobile.png).
- [Acciones locales del feed](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-h08-local-actions.png).

Siguiente unidad: **V21 P01 Cabecera y About de Perfil**, según el [plan v21](weldoo-v21-implementation-plan-es.md). Perfil no se implementa como parte de H08.
