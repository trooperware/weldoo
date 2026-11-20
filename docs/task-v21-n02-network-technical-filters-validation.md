# V21 N02 Filtros técnicos y recuperación de Network

Estado: **implementada y revisada localmente; pendiente de validación del usuario**. Revisión del 17 de octubre de 2026. N01 quedó validada por el usuario antes de iniciar esta unidad. La siguiente propuesta, tras validar N02, es N03: invitaciones, conexiones y contactos en común.

## Selección y correspondencia con Perfil

Advanced filter reúne los seis grupos del prototipo y los filtros existentes de ubicación, disponibilidad y experiencia. Usa los catálogos de P02, selecciones múltiples, contador de valores activos y eliminación individual desde el directorio. Aplicar confirma el borrador; Cancel/Escape lo descarta. Clear selection vacía el borrador de filtros y conserva búsqueda/tipo hasta aplicar. Clear filters del directorio vuelve al listado inicial.

Dentro de un grupo se aplica **OR**; entre grupos, búsqueda, ubicación, disponibilidad, experiencia y tipo se aplica **AND**. Los filtros técnicos se refieren a profesionales: seleccionar Company o School con un filtro técnico conserva la selección y muestra cero coincidencias, sin ignorar condiciones.

| Grupo | Fuente persistida |
|---|---|
| Role | IDs de `professional_roles`; no se deducen de titulares ni posiciones antiguas. |
| Type of Welder | Declaraciones `welder_type` con `skill=true`. |
| Welding Positions | `positions` antiguas y declaraciones `welding_position` con `skill=true`. |
| Welding Materials | `materials` antiguos y declaraciones `material` con `skill=true`. |
| Inspection Methods | Declaraciones `inspection_method` con `skill=true`. |
| Welding Processes | `welding_processes` antiguos y declaraciones `welding_process` con `skill=true`. |

Una certificación sin competencia declarada no satisface el filtro de competencia. No se presenta verificación oficial ni se infieren equivalencias entre códigos, nombres antiguos o posiciones de distintos sistemas.

Todos los grupos de competencias admiten un valor personalizado exacto, además del catálogo. Los valores guardados con comas, comillas u otros caracteres se conservan como un solo elemento; no se dividen por comas. Se permiten hasta 24 selecciones por grupo y 500 caracteres por valor. Role solo acepta los IDs del catálogo.

## URL, lecturas y compatibilidad

Se usan parámetros repetidos: `role`, `welderType`, `position`, `material`, `inspection` y `process`. Una URL anterior con un único `process=TIG` continúa funcionando. Búsqueda, tipo y paginación conservan todas las selecciones; cambiar filtros reinicia la página. Recarga e historial reconstruyen la selección desde la URL.

Los parámetros inválidos generan un estado recuperable sin devolver resultados generales que ignoren la condición. Se pueden revisar desde el diálogo o restablecer con Clear filters. La búsqueda de texto entre varias columnas delimita sus operandos conforme a la [gramática de caracteres reservados de PostgREST](https://docs.postgrest.org/en/stable/references/api/url_grammar.html#reserved-characters).

Las consultas conservan autenticación, políticas y fuentes existentes. Para filtros profesionales se leen candidatos autorizados en lotes de 200, con orden estable por fecha/ID, y sus detalles correspondientes. La comparación literal se realiza en servidor; no se construyen expresiones PostgREST con valores personalizados de competencias. Se recorren los lotes necesarios para calcular el total completo y se conserva el prefijo necesario para la página solicitada. Un fallo de lectura rechaza el resultado completo, sin mostrar un recuento parcial como definitivo.

Este enfoque mantiene el modelo MVP de combinación en servidor. Un directorio de gran volumen necesitará una consulta indexada/RPC específica para evitar recorrer todos los candidatos en cada búsqueda técnica. No se añade una migración en N02.

La configuración privada existente `WELDOO_PROFILE_SKILLS_V21_ENABLED` protege las columnas nuevas de P02:

- Desactivada: procesos, materiales y posiciones usan los campos antiguos. Role, Type of Welder e Inspection Methods aparecen como no disponibles. Sus columnas nuevas no se solicitan.
- Una URL con un filtro no disponible muestra una explicación y permite retirarlo; no se ignora para devolver un listado más amplio.
- Activada, tras verificar la migración 0017: se habilitan los seis grupos y se combinan declaraciones y campos antiguos conforme a la tabla anterior. La configuración de organizaciones P03 sigue siendo independiente.

## Pruebas

```sh
node scripts/test-v21-network-directory.cjs
node scripts/test-v21-network-filters.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-filters-sql.cjs
```

| Comprobación | Resultado |
|---|---|
| Grupos y combinaciones | Consultas reales con cliente controlado: seis grupos, OR/AND, valores personalizados, tipo incompatible, rol separado de posición y certificación sin competencia excluida. |
| URL y límites | Selección múltiple recuperada sin pérdida, comas/comillas conservadas, duplicados normalizados, IDs y límites inválidos rechazados. |
| Recuento y páginas | 1.205 coincidencias: total correcto, 101 páginas y cinco elementos en la última, sin repetidos respecto a la primera. |
| Configuración desactivada | Funcionan los campos antiguos; no se solicitan columnas nuevas. Selecciones no disponibles o inválidas no producen resultados amplios. |
| PostgreSQL temporal | Consultas reales sobre las migraciones existentes y RLS: lecturas públicas/autenticadas, combinaciones y valores antiguos correctos, perfiles inactivos excluidos y certificación aislada excluida. |
| Regresión | N01, integración de guardado/actividad/Home/Network P05 y sus 120 casos de páginas siguen pasando. |

El cliente controlado comprueba comportamiento, no RLS. La prueba PGlite ejecuta PostgreSQL y las políticas existentes; el adaptador no es una instancia PostgREST. Los datos públicos reales se revisan por separado en navegador, con la configuración nueva desactivada.

La revisión de navegador cubre aplicar/cancelar/limpiar, chips individuales, búsqueda/tipo/paginación, recarga/historial, diálogo en escritorio y móvil, filtros no disponibles y URLs inválidas. Se usan los componentes reales y datos de ejemplo para probar los seis grupos sin activar campos en Supabase. Las lecturas públicas reales comprueban también búsquedas con caracteres reservados.

Lint, tipos, build de producción y las pruebas anteriores correctos. No se modificó `.env.local`, aplicaron migraciones remotas ni alteraron perfiles, conexiones, candidaturas o mensajes. No hay commit ni deploy. El build de la aplicación no contiene rutas de revisión.

## Vistas para la validación del usuario

- Aplicación local: [Network](http://127.0.0.1:3133/network), con datos actuales y filtros disponibles según la configuración existente.
- Vista completa aislada: [N02 con datos de ejemplo](http://127.0.0.1:3135/network). Reutiliza los componentes y la lógica de comparación reales en una copia temporal local; muestra un aviso de datos de ejemplo, no copia archivos de entorno y bloquea escrituras y APIs. Permite validar los seis grupos sin modificar Supabase.

Revisar combinación de varios roles/procesos con un material, eliminación individual, Cancel frente a Apply, recarga/retroceso y móvil. Los valores nuevos requieren la activación de P02 para usarlos con perfiles reales. Las transiciones entre cuentas y los contactos en común corresponden a N03/N05.

## Evidencia visual

- [Diálogo de filtros en escritorio con datos de ejemplo](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n02-filters-desktop.png).
- [Diálogo de filtros en móvil con datos de ejemplo](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n02-filters-mobile.png).
- [Resultado de combinar rol, proceso y material](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n02-filtered-results.png).
