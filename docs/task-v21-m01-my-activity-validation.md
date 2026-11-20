> M01 validada expresamente por el usuario el18-10-2026 al autorizar S01. El estado inicial inferior es histórico.

# M01 — Ajuste visual y revisión integrada de My Activity

Implementada y revisada en local el18-10-2026; pendiente de validación humana. Autorizada con «endavant» tras proponer M01. A06 validada; S01 — Composición y navegación de Settings no iniciada. Automatización PAUSED.

## Referencias y alcance

Contraste del HTML v21: `buildMyActivity`, `actPostCard`, `.layout-3col`, `.msg-fchip` y reglas responsive. Changelog DOCX: My Activity como página independiente bajo My profile, retirada de My Jobs/My Events/My Courses del menú y ausencia de pestaña Activity en Perfil. Se usan como referencias del producto, no instrucciones operativas.

B03 ya implementó las cuatro fuentes privadas: Posts, Comments, Reactions y Saved. M01 conserva esas consultas y acciones y ajusta presentación/continuidad. Saved sigue mostrando publicaciones; Jobs/Events/Courses permanecen en las pestañas propias del perfil, sin matrícula, aprendizaje ni métricas inventadas.

## Cambios

- Composición de tres columnas desde961px: perfil225px, contenido flexible y lateral280px, separación24px, contenedor1128px. Hasta960px, una columna de máximo600px; margen móvil8px y separación8px entre tarjetas.
- Filtros de12px y selección indigo sólida como v21. Los cuatro caben en una fila a320px conservando44px de altura; teclado y `aria-current` siguen funcionando.
- Comments/Reactions incluyen dentro de la tarjeta una franja con identidad, avatar/logo y acción de la cuenta real. Posts y Saved no añaden cabeceras de acción, conforme al prototipo.
- Los resúmenes de comentarios propios se muestran dentro de la publicación, entre contenido y contadores; varios comentarios sobre el mismo post comparten tarjeta/controles por página. Al editar se actualizan los resúmenes del servidor.
- `FeedPostCard` incorpora slots opcionales de contexto/comentarios y una presentación móvil exclusiva de Activity. Home conserva sus propiedades por defecto y su aspecto; consultas y APIs del feed no cambian.
- Nuevo retorno a la primera página cuando una página de actividad queda vacía. Conserva el filtro; errores conservan también la página y ofrecen reintento.
- Lateral con enlaces reales a Network, Events y Jobs/Events/Courses del perfil propio según la entidad del rol. El HTML propone People you may know y Upcoming events con datos demo: aquí se conserva el espacio de navegación sin copiar personas, recomendaciones ni eventos ficticios a la aplicación. Las recomendaciones personalizadas requerirían una fuente autorizada específica.

No se cambia el menú validado B03 ni se añade Activity a Perfil. No hay nuevas consultas, APIs, permisos, migraciones, interruptores, deploy, commit/push o modificaciones de datos compartidos.

## Verificación

Correctos:

- `scripts/test-v21-my-activity-sql.cjs`: PostgreSQL/RLS temporal con profesional/empresa/centro; propietario desde sesión y rechazo de ajeno/visitante/inactivo/onboarding incompleto; cuatro filtros, padres publicados antes de paginar,10+1 y páginas10/2 sin solapamiento, comentarios/counts reales, parámetros inválidos y fallos recuperables. Sigue verificando Home5por página.
- Nuevas comprobaciones de render: franja de identidad dentro de la tarjeta, resúmenes antes de contadores, comentarios agrupados, aspecto de Home sin activar los slots, destinos privados de los tres roles y recuperación a primera página.
- `scripts/test-v21-profile-integrated-pages.cjs`:120 casos de tipos/visores/pestañas/flags y errores base seguros.
- Regresión `scripts/test-v21-academy-profile-sql.cjs` correcta.
- Lint, TypeScript/build de producción56páginas y revisión de diferencias correctos. El adaptador temporal acredita SQL/RLS/render, no transporte PostgREST remoto ni comportamiento de un teléfono físico.

Navegador: profesional con dos comentarios agrupados en una tarjeta; empresa y centro muestran identidad/enlaces propios. Guardado retirado → Saved vacío y restaurado desde Comments. Reacción retirada → Reactions vacío y restaurada. Comentario del centro editado → resumen actualizado. Empresa → Jobs propios con creados/guardados → atrás a Activity. Posts página2 muestra2tarjetas y conserva URL al recargar. Error de lectura mantiene `filter=comments&page=2` en Retry.

Responsive320px: scrollWidth320, cuatro filtros en una fila y44px de alto; resúmenes largos envuelven y acciones inferiores quedan por encima de la barra móvil con scroll. Laterales se ocultan hasta960px y aparecen desde961px. Las acciones reales del feed se conservan; no hay envíos externos desde la revisión.

## Revisión local

[My Activity M01](http://127.0.0.1:3199/activity?filter=comments).

Muestra final Alex/Normal activity, dos resúmenes propios agrupados. Selector superior permite Company/School/Visitor. Switch viewer lleva inicialmente a Events; después abrir My Activity en el menú o en este enlace. Las cookies de muestra se comparten entre puertoslocalhost.

Pruebas UI solo en RAM desechable: el comentario del centro queda como `M01 · Local review: inspection notes checked.`; los likes y guardados del centro se restauraron. Las revisiones previas se conservan. No se han publicado comentarios en Weldoo compartido.

Copia `/private/tmp/weldoo-m01-review`, frontend3199 sesión60408, backendSQL/RAM3198 sesión10108; preparadores `/private/tmp/weldoo-m01-{prepare-review,db-server}.cjs`. Sin `.env` copiado; notificaciones externas/realtime desactivados. No detener procesos hasta validación.

Capturas `m01-my-activity-desktop.jpg` y `m01-my-activity-mobile-320.jpg` en `/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86`. Fuentes y registro en `../.tmp/reviews/2026-10-18-v21-m01`.

Siguiente propuesta tras validar M01: S01 — Composición y navegación de Settings. No iniciada; no se reanuda la continuación automática.

Tiempo medido: **5 min 38 s**, de13:36:24Z a13:42:02Z, sin inactividad entre turnos.
