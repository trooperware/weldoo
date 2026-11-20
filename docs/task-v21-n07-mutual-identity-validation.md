# V21 N07 — Identidad coherente de empresas y centros en contactos en común

Estado: **validada por el usuario el 17 de octubre de 2026**. El usuario validó N06 y autorizó N07 el 17 de octubre de 2026. N07 es una unidad derivada de la revisión de diseño, no un código literal del changelog. No se ha hecho deploy, commit, push ni aplicado SQL remoto.

## Resultado

La lista de contactos en común resuelve ahora la identidad de una organización con el mismo criterio que People y Message:

| Caso | Nombre e imagen | Destino del perfil |
|---|---|---|
| Empresa con una entidad | Nombre de empresa y logo; avatar del propietario si el logo es nulo | `/companies/{entityId}` |
| Centro con una entidad | Nombre del centro y logo; avatar del propietario si el logo es nulo | `/training-providers/{entityId}` |
| Entidad ausente o varias entidades del mismo tipo y propietario | Nombre/avatar de la cuenta, como People y Message | Sin enlace de entidad arbitrario |
| Profesional | Nombre y avatar del profesional | `/professionals/{profileId}` |

El identificador del miembro sigue siendo el de cuenta. Los mensajes y las relaciones conservan ese identificador; un ID de entidad sirve para navegar al perfil. La descripción breve continúa siendo la del perfil, como en People y Message.

La identidad se resuelve antes de ordenar y paginar: la organización se coloca por el nombre que se muestra, con el UUID de cuenta para desempatar. Cada página conserva el máximo de 20 miembros. Los cambios de nombre o logo se leen de su fuente al solicitar la lista; no se copian sobre el nombre del propietario ni se guardan duplicados de identidad.

Se mantienen los miembros aceptados, activos y con onboarding completo, los recuentos y la privacidad del grafo. Una entidad ausente o ambigua no convierte una conexión aceptada en cero ni permite elegir una entidad al azar.

## Migración local 0021

`src/db/migrations/0021_network_mutual_member_identity.sql` reemplaza el cuerpo de `network_mutual_connections_v21`. Conserva la firma, parámetros, campos JSON, validaciones de sesión, límite de 50 destinos, paginación y permisos de 0019. No modifica esa migración histórica ni añade endpoints o tablas.

La consulta incorpora los nombres/logos de entidades únicas a los miembros del detalle solicitado. Mantiene las concesiones autenticadas, la denegación a PUBLIC/anon, `SECURITY DEFINER` con `search_path` vacío y las políticas RLS existentes. Las búsquedas por propietario disponen de los índices del esquema inicial, comprobados por el preflight. No se hacen consultas adicionales desde el navegador para resolver cada miembro.

`src/db/checks/n07-mutual-identity-preflight.sql` es de solo lectura: muestra el marcador de la revisión de la función, sus permisos/configuración, los índices de propietario y el estado RLS de las cuatro tablas implicadas. El marcador en el comentario identifica esta revisión; no sustituye comprobar el historial de migraciones ni probar los resultados reales.

La migración solo se ha ejecutado sobre PostgreSQL temporal local. Antes de activar el destino: revisar qué migraciones faltan, aplicar las necesarias en orden hasta 0021, ejecutar los preflights de N03 y N07 y comprobar el resultado con cuentas de prueba autorizadas. Sigue usándose `WELDOO_NETWORK_MUTUALS_V21_ENABLED`, desactivada en el entorno local con datos actuales; `.env.local` no se ha cambiado. `.env.example` documenta la dependencia de 0019/0021. No se ha añadido otro interruptor.

## Verificación

```sh
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-mutual-identity-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-connections-sql.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-network-integrated-sql.cjs
npm run lint
npm run build
```

Resultados correctos. La prueba específica reproduce primero el nombre anterior de la cuenta con 0019, aplica 0021 y compara la respuesta real de la RPC con las consultas de People y destinatarios de Message. Cubre:

- Empresa y centro con nombre y logo distintos de los del propietario; ID de cuenta conservado y enlace de entidad correcto.
- Logo nulo, avatar nulo, entidades ausentes y duplicadas en ambos tipos. Mismo criterio de alternativa y recuentos conservados.
- Identidad del profesional conservada aunque exista una entidad que no corresponda a su tipo de cuenta.
- Exclusión de miembros desactivados o con onboarding incompleto.
- Orden por nombre visible antes de paginar, dos nombres iguales con desempate estable y páginas de 20/3 para 23 miembros.
- Handler GET real, respuesta privada sin caché, autenticación, destinos/páginas inválidos, límites de consulta y configuración desactivada.
- RLS: siguen sin poder leerse directamente las conexiones entre dos cuentas ajenas. Preflight comprobado antes y después de la migración.

La regresión de conexiones y la integración de Network/People/Message ejecutan también 0021. Pasan las transiciones, los controles de tres roles y visitante, retirada, envío obsoleto y reconexión con el historial existente. Las escrituras son de muestras en PostgreSQL temporal, sin efectos en Supabase compartido.

En navegador se comprueban los 23 miembros, paginación 20/3, nombres/logos de ambas organizaciones y igualdad exacta de nombre, URL e imagen con People. El chat existente de empresa muestra esa misma identidad. No se ha enviado ningún mensaje en la revisión visual. El diálogo se revisa además a 390 px: ocupa 358 px con márgenes de 16 px, sin desbordamiento horizontal y con textos largos legibles. Se restaura el tamaño normal del navegador.

Lint, tipos y build pasan. El build no incorpora las rutas de revisión. La vista aislada no contiene archivos `.env` privados. La muestra usa las páginas y APIs reales con un adaptador de transporte hacia PostgreSQL temporal; no certifica PostgREST, sesiones, realtime o permisos del entorno remoto. No se ha realizado una prueba de carga de redes grandes.

## Validación del usuario

Abrir [Network N07 con Blair](http://127.0.0.1:3145/network?q=Blair) y pulsar **23 mutual connections**:

1. La primera página muestra **Sample Training Centre** con su logo verde, en lugar de School Account.
2. La segunda muestra **Sample Welding Company** con su logo azul, en lugar de Company Account.
3. Comprobar que los enlaces abren la entidad correspondiente y comparar con [People de Alex](http://127.0.0.1:3145/professionals/11000000-0000-4000-8000-000000000001?tab=people&peoplePage=2). Message de la empresa abre el historial existente.

- [Centro en contactos en común](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n07-centre-mutuals.png).
- [Empresa en contactos en común](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n07-company-mutuals.png).
- [Diálogo en móvil](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-n07-mutuals-mobile.png).

La copia está en `/private/tmp/weldoo-n07-review`; la aplicación usa 3145 y PostgreSQL temporal 3144. Los scripts y el resultado de comprobación se conservan en `../.tmp/reviews/2026-10-17-v21-n07/`, fuera de la raíz Git. Los nombres y logos son muestras, no cuentas compartidas.

El usuario validó N07 y autorizó N08 para ajustar la cuadrícula responsive de Network en local; los cambios de filtros y el menú siguen separados. N02 y N05 mantienen su confirmación formal pendiente. El paquete de deploy congelado hasta N02 debe regenerarse antes de publicar; no incluye estos cambios ni las migraciones 0019–0021.
