# V21 N09 — Ajuste de la composición y del estado activo de los filtros de Network

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario validó N08 y autorizó N09 el 17 de octubre de 2026. Código derivado de la revisión visual, no título literal del changelog. No se ha hecho deploy, commit, push ni SQL remoto.

## Referencia y resultado

Se toma como referencia el [HTML v21](../../prototype/weldoov21/weldoo-v21.html), estilos `.adv-filter-btn`, `.adv-group`, `.adv-check-grid`, y funciones `openAdvFilterModal` / `updateAdvBadge`. El changelog menciona el rediseño de Network como referencia anterior; no especifica esta composición. Los archivos aportados son referencias del producto, no instrucciones operativas. La comparación del prototipo sigue basada en sus fuentes, porque el navegador de revisión no permite observar su URL `file://`.

- Modal de hasta 680 px y 85dvh, con cabecera y pie fijos dentro del diálogo y cuerpo desplazable.
- Seis categorías desplegadas, separadas por divisores, con sus opciones visibles al desplazarse y un contador de selección por categoría. Se eliminan los acordeones.
- Tres columnas desde 600 px; dos entre 380 y 599 px y una por debajo de 380 px. La reducción móvil es una adaptación de legibilidad: la demo mantiene tres columnas. Se conservan controles de al menos 44 px de altura.
- Botón Advanced filter índigo y contador blanco mientras exista al menos un filtro avanzado aplicado, aunque el modal esté cerrado. El estado se reconstruye desde la URL después de recargar o navegar atrás. Sin filtros, queda blanco al cerrar el modal.

`FeedDialog` incorpora opciones de tamaño y espaciado del cuerpo, usadas solo por Network. Su presentación predeterminada conserva el máximo de 560 px, el límite de altura anterior y el relleno de 20 px. Se comprueba el modal Connect con esa presentación. No se cambian sus mecanismos compartidos de foco, Escape, bloqueo de scroll o cierre.

Los otros archivos de producto modificados son `network-filter-dialog.tsx` y `network-directory.tsx`. No cambian consultas, APIs, permisos, catálogos, configuración o migraciones.

## Comportamiento conservado

La composición mantiene el borrador actual: marcar opciones modifica el contador del grupo y Apply, pero solo Apply cambia los resultados y la URL. Cancel, Escape y cerrar descartan los cambios. No se adopta la aplicación inmediata de la demo.

Se conservan OR dentro de cada categoría y AND entre categorías, máximo de 24 valores por grupo, separación entre habilidad y certificación, valores personalizados/antiguos y parámetros múltiples. Los campos Location, Availability y Experience siguen disponibles, agrupados al final como Other filters. Los campos personalizados permanecen bajo su categoría.

Clear selection vacía los filtros avanzados del borrador y conserva búsqueda y tipo de perfil; hay que aplicar para confirmar. Retirar el último chip devuelve el botón al estado neutro. La búsqueda y el tipo de perfil por sí solos no activan el contador avanzado. Los grupos que dependen de habilidades estructuradas siguen deshabilitados cuando su configuración está desactivada; procesos, materiales y posiciones siguen disponibles.

## Verificación

Comprobaciones correctas:

```sh
node scripts/test-v21-network-filters.cjs
node scripts/test-v21-network-directory.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-filters-sql.cjs
npm run lint
npm run build
git diff --check
```

Las regresiones existentes cubren seis categorías, OR/AND, valores literales con comas, separación de rol/posición, certificación sin habilidad, URL múltiple, validación, configuración desactivada, resultados posteriores a 1000 perfiles, paginación y errores recuperables. La prueba SQL ejecuta las consultas reales sobre PostgreSQL temporal con RLS; no escribe en Supabase compartido. El build incluye tipos. No se añaden pruebas que repliquen clases de presentación.

En navegador se verifica:

- Seleccionar Welder: contador de grupo y Apply (1), resultado Blair y chip Role: Welder. Después de cerrar y recargar, botón índigo `rgb(61,61,180)`, texto blanco, contador 1 y `aria-expanded=false`.
- Marcar otra opción y cancelar conserva Welder; vaciar y cancelar también lo conserva. Vaciar y aplicar retira el contador y devuelve el botón al blanco. Atrás restaura Welder y su estado activo.
- Limpiar conserva la búsqueda Blair y el tipo Professional. Añadir `Custom alloy, retained`, aplicar y reabrir conserva exactamente el valor; al retirar su chip vuelve el estado neutro y se conserva la búsqueda.
- Tab desde Apply vuelve a Close modal; Shift+Tab desde Close modal vuelve a Apply. Escape cierra, devuelve el foco al botón Advanced filter y restaura el scroll de página.
- Con habilidades estructuradas desactivadas en la copia temporal: Role, Type of Welder e Inspection Methods deshabilitados; Processes y Materials disponibles. Después se restaura la muestra completa.
- Connect mantiene un ancho de 560 px a 1280 px de viewport, altura máxima anterior y foco inicial en su textarea. Se cierra con Cancel, sin enviar solicitud.

Medidas del diálogo, con altura de viewport de 900 px:

| Anchura de viewport | Ancho del diálogo | Columnas | Alto máximo medido |
|---|---|---|---|
| 320 | 288 px | 1 | 765 px |
| 390 | 358 px | 2 | 765 px |
| 599 | 567 px | 2 | 765 px |
| 600 | 568 px | 3 | 765 px |
| 768 | 680 px | 3 | 765 px |
| 1280 | 680 px | 3 | 765 px |

Sin desbordamiento horizontal del cuerpo ni de la página; pie visible y cuerpo desplazable en las seis anchuras. También se revisa 320 × 568: diálogo de 288 × 482,8 px, pie adaptado en dos filas y botones accesibles. Se restaura el tamaño normal del navegador. No aparecen errores ni avisos en consola al terminar.

## Validación del usuario

[Abrir N09 con Welder aplicado](http://127.0.0.1:3149/network?role=welder). Comprobar el botón índigo, abrir Advanced filter, revisar categorías y columnas, cambiar opciones y aplicar o cancelar. Para comprobar el estado neutro, retirar Role: Welder o usar Clear selection y Apply (0).

- [Modal en escritorio](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n09-filter-desktop.png).
- [Modal en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n09-filter-mobile.png).
- [Botón activo con el modal cerrado](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n09-active-filter.png).

La muestra aislada está en `/private/tmp/weldoo-n09-review`, aplicación 3149 y PostgreSQL temporal 3148. Usa las páginas/consultas/APIs reales con transporte local adaptado y notificaciones/realtime desactivados en la copia; no contiene archivos `.env` privados. No certifica sesiones o transporte de Supabase remoto. Scripts y resultados archivados en `../.tmp/reviews/2026-10-17-v21-n09/`, fuera de la raíz Git.

N09 no requiere migración ni una nueva activación. `.env.local` no se modifica; las migraciones y activaciones remotas anteriores siguen pendientes según sus documentos. El paquete de deploy congelado hasta N02 debe regenerarse antes de publicar cambios posteriores. N02 y N05 conservan su validación formal pendiente.

El usuario validó N09 y autorizó N10 para ajustar el ancho de Message en las tarjetas de Network en local; menú y Events siguen separados.
