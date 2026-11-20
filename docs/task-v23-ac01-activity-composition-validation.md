# V23 AC01 — Composición de Activity dentro del perfil

Composición implementada y verificada en local.

Activity conserva cabecera, pestañas y columna lateral del perfil. Menú de categorías propio Posts, Comments, Reactions, Saved; perfil público solo categorías con datos y sin Saved; si solo hay Posts no se dibuja un menú vacío. Un único panel de resultados y selección en la misma URL del perfil, sin ir a /activity.

Referencia en navegador a 1440: menú 160 px, separación 20 px, borde superior del contenido a 32 px de la cabecera. Aplicación final medida en navegador: 160 px, 20 px y 32 px. Menú con radio 14, padding 10 y estilo activo; disposición móvil se revisa en AC07. El error de lectura conserva categoría para reintento; selección inválida/no pública vuelve a Posts y no ejecuta lectura privada.

Tres pruebas nuevas de composición, categorías públicas, ausencia de destino antiguo y errores pasan. TypeScript, lint y build correctos. [Captura](assets/v23-ac01-profile-activity-composition.jpg).

AC02 debe retirar del nuevo Activity de perfil los controles heredados Repost/Share/opciones: actPostCard de la referencia solo muestra Like y Comment. El defecto queda identificado y se aborda en la siguiente tarea; no se da por terminada la pantalla Activity completa.
