# V21 B03 — Menú My Activity y navegación por rol

Estado: **implementada y revisada en local; validada por el usuario el 17 de octubre de 2026**. El usuario validó N11 y autorizó completar el menú el 17 de octubre de 2026. B01 (estilos y cabecera) y B02 (navegación móvil y transición del menú) ya estaban implementadas y revisadas localmente. B03 es una unidad nueva para cerrar la parte aplazada en B02; no es un código literal del changelog.

No se ha hecho deploy, commit, push, migración remota ni modificación de datos compartidos.

## Menú y destinos

Se usa el orden del changelog y del dropdown del prototipo: **My profile → My Activity → Settings → Log out**. Se aplica también al drawer móvil para mantener los mismos destinos. Se retiran My Jobs y los accesos directos de gestión del menú. La navegación principal Home/Network/Events/Jobs/Academy permanece en cabecera/barra inferior.

My profile conserva el perfil público propio según el rol. Los destinos equivalentes ya implementados en P04 siguen disponibles:

| Rol | Acceso desde el perfil |
|---|---|
| Profesional | Jobs: candidaturas y ofertas guardadas; Events/Courses: intereses y guardados. |
| Empresa | Jobs: ofertas creadas, guardados, Manage company jobs y Review applications. |
| Centro | Events/Courses: contenido creado, intereses, guardados, Manage courses and events y Review interests. |

No se eliminan las rutas antiguas ni se cambian los permisos de gestión. Settings conserva su página actual: esta entrega comprueba la navegación, no implementa las preferencias futuras. Log out utiliza la acción existente. El menú de escritorio se cierra también al seleccionar la página que ya está abierta.

## Destino funcional My Activity

Se crea `/activity`, independiente del perfil, siguiendo `openMyActivity` / `buildMyActivity` del HTML v21. No se añade una pestaña Activity al perfil. Los filtros son **Posts, Comments, Reactions y Saved**:

- Posts: publicaciones propias publicadas.
- Comments: comentarios propios publicados sobre publicaciones publicadas; se muestra el comentario junto al post. Varios comentarios del usuario en un mismo post comparten una tarjeta por página, evitando duplicar controles e identificadores.
- Reactions: publicaciones a las que el usuario ha dado Like.
- Saved: publicaciones guardadas; no mezcla ofertas o cursos, que conservan sus pestañas del perfil.

La identidad del usuario se obtiene de la sesión en la página y se vuelve a verificar en la consulta. El cliente no elige un propietario por URL. Se exige cuenta activa con onboarding completo y rol profesional, empresa o centro. Los joins de publicaciones publicadas se aplican antes de paginar, además de RLS.

Las consultas seleccionan hasta once acciones para mostrar diez y detectar página siguiente. Ordenan por fecha y UUID; el filtro y la página se conservan en URL. Hay estados vacíos, selección inválida y error con recuperación sin ampliar silenciosamente los resultados. Un fallo de autenticación no expone actividad.

Se reutilizan tarjetas, imágenes, acciones y presentación del feed. La hidratación compartida conserva el feed de Home de cinco publicaciones por página. Crear, editar o retirar un comentario refresca también los datos del servidor para mantener actualizado su resumen en My Activity. Like y Saved mantienen sus acciones y refresco existentes.

No se copian datos demo a Weldoo ni se inventan estadísticas, progreso, inscripción, XP o historial. Se utilizan las tablas, índices de propietario y RPC de comentarios existentes; no se necesita una nueva migración ni interruptor. La ampliación de My Activity para otras áreas sigue ligada a sus fuentes persistidas y futuras unidades.

## Verificación

Pasan:

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-my-activity-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-integrated-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-mutual-identity-sql.cjs
node scripts/test-v21-profile-integrated-pages.cjs
node --test tests/site-access.test.mjs
npm run lint
npm run build
git diff --check
```

La prueba nueva ejecuta consultas reales sobre PostgreSQL temporal con RLS para los tres roles. Cubre separación de propietarios, anónimo/inactivo/onboarding incompleto, cuatro filtros, publicaciones ocultas antes de paginar, diez/dos acciones, desempates, comentarios y contadores reales, vacíos, errores de lectura, parámetros inválidos/repetidos y continuidad de Home. La página real también se comprueba para recuperación y redirección; dos comentarios sobre el mismo post generan una sola tarjeta.

El adaptador de pruebas incorpora joins de posts, RPC reales de comentarios y una cola compartida de acceso al motor temporal para sus lecturas/escrituras. Pasa la regresión integrada de Network/People/Message, identidad de organizaciones y los 120 casos de páginas de Perfil. Las seis pruebas de acceso privado pasan con el aviso previo de Node sobre formato de módulo.

En navegador se comprueban los cuatro elementos del menú para los tres roles, destinos de gestión desde Perfil, cuatro filtros, página segunda de dos publicaciones, recarga y recuperación de filtro inválido. Retirar Saved o Like actualiza la lista. Editar un comentario actualiza su vista y su resumen de actividad. Estas operaciones solo modifican la muestra desechable; se restaura después.

Se verifican flechas/Escape/foco del menú de escritorio, cierre al navegar a la misma página, drawer móvil, scroll restaurado y salida de sesión en escritorio/móvil. El visitante que intenta abrir `/activity` va a Sign in. A 320, 390, 768 y 1280 px se mantienen cuatro filtros sin desbordamiento horizontal; a 320 × 568 el drawer deja visible Log out.

Durante la revisión, Settings detectó que la sesión simulada no incluía `app_metadata`, campo presente en un usuario Supabase real. Se completó ese adaptador de muestra y se repitió la navegación correctamente. No fue necesario cambiar Settings. La vista local no certifica autenticación Supabase/PostgREST, notificaciones externas, realtime, carga de medios o teléfono físico.

## Validación del usuario

[Abrir My Activity B03](http://127.0.0.1:3155/activity). Abrir el menú y comprobar el orden; revisar Posts/Comments/Reactions/Saved, móvil, empresa y centro. Los accesos de gestión están en las pestañas propias del perfil. La barra permite cambiar de cuenta y Reset sample restaura únicamente PostgreSQL temporal.

- [Menú de escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-b03-menu-desktop.png).
- [Menú móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-b03-menu-mobile.png).
- [My Activity en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-b03-activity-mobile.png).
- [Comentario y resumen actualizados](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-b03-activity-comments.png).

Vista en `/private/tmp/weldoo-b03-review`, aplicación 3155 y PostgreSQL temporal 3154. Usa fuentes/APIs reales con transporte adaptado, identidad de muestra completa, notificaciones desactivadas y salida de sesión limitada a su cookie de revisión. No contiene `.env` privados. Scripts y resultados se conservan en `../.tmp/reviews/2026-10-17-v21-b03/`, fuera de la raíz Git.

`.env.local` no se modifica. Las migraciones/activaciones remotas previas y la regeneración del paquete congelado hasta N02 siguen pendientes antes de publicar. N11 está validada; N02/N05 mantienen su registro histórico de confirmación formal.

El usuario validó B03 y autorizó E01 en local el 17 de octubre de 2026. [Entrega E01](task-v21-e01-events-composition-validation.md).
