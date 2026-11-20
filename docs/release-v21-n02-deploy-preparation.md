# Preparación de deploy — v21 hasta N02

Revisión: 17 de octubre de 2026. Estado: **candidato local preparado; publicación y migraciones remotas pendientes**.

El paquete guardado es una instantánea hasta N02. Después se validaron N03 y [N04](task-v21-n04-people-message-validation.md) y se autorizó el [cierre N05 en local](task-v21-n05-network-people-integrated-validation.md), aplazando el deploy. Las posteriores correcciones [N06](task-v21-n06-people-visual-validation.md), [N07](task-v21-n07-mutual-identity-validation.md), [N08](task-v21-n08-network-responsive-validation.md), [N09](task-v21-n09-network-filter-design-validation.md) y [N10](task-v21-n10-network-message-width-validation.md) también quedan fuera del paquete; estos cambios y las migraciones 0019–0021 no están en ese archivo. La [revisión final N11](task-v21-n11-network-people-final-review.md) comprueba el conjunto local; no actualiza el archivo congelado ni valida el entorno remoto. B03 añade después el menú definitivo y `/activity`; tampoco forma parte de ese archivo congelado. E01 adapta posteriormente la composición y las tarjetas de Events; tampoco se incluye en ese paquete. E02 y la migración 0022 también quedan fuera: sus filtros/calendario necesitan migración, preflight y activación propios. E03 y sus cambios de detalle/acciones también quedan fuera del paquete congelado. E04 y su migración 0023 de permisos tampoco están incluidos. E05 también queda fuera del paquete congelado; su revisión integrada solo certifica el entorno local descrito. Regenerar y verificar el candidato antes de la próxima publicación.

## Alcance y punto de partida

El candidato reúne el trabajo local de Base, Home, Perfil y Network N01/N02, junto con sus documentos de validación. N01 está validada por el usuario. N02 está implementada y revisada localmente, pero sigue pendiente de su validación. N03 no forma parte de esta preparación. Las comprobaciones de guardado con cuentas reales y activación de Perfil siguen pendientes, como recoge P05.

Repositorio comprobado: `trooperware/weldoo`, rama local `main`, base `f3d79ea30903ecbe955ede779eae799b104ca4d2`. El código del candidato contiene los cambios locales sin commit; no se ha hecho push, publicado una Preview ni modificado producción.

GitHub registra como última publicación Production correcta la del 16 de septiembre de 2026, asociada a esa base: [deployment de Vercel](https://vercel.com/jaumeescu-s-projects3/weldoo/6m7J9Ns8qcwR89yuw1fuRk7sprfC). La URL inmutable consultada redirige a la protección SSO de Vercel; esa comprobación no valida el contenido de la aplicación publicada ni sus variables de entorno.

## Configuración reproducible

| Ajuste | Valor preparado |
|---|---|
| Root Directory | `.`: la carpeta local `app` es la raíz del repositorio Git |
| Framework | Next.js |
| Node.js | `24.x`, declarado en `package.json` y `.nvmrc` |
| Instalación | `npm ci`, con `package-lock.json` incluido |
| Build | `npm run build` |
| Next / eslint-config-next | `16.4.2`, versiones exactas |
| Salida | Predeterminada de Next.js |

`vercel.json` declara framework, instalación y build. `.vercelignore` excluye archivos de entorno privados, cachés y artefactos locales. No ejecuta migraciones durante el build.

Se actualizaron dependencias compatibles para corregir los avisos detectados en producción. La auditoría de dependencias de producción da **0 avisos**. La auditoría completa conserva **5 avisos altos en herramientas de desarrollo**, relacionados con `braces` y la cadena de ESLint; la solución automática propuesta implicaba una versión incompatible de eslint-config-next y no se aplicó. Esto no sustituye una revisión de seguridad de la aplicación.

## Entorno y base de datos

La lectura del contrato OpenAPI de la base configurada en `.env.local`, realizada el 17 de octubre, no expone todavía los seis campos y las dos funciones de las migraciones 0017/0018. Ambas configuraciones locales están desactivadas. No se ha aplicado SQL remoto ni alterado `.env.local`.

| Migración pendiente de verificar/aplicar | Activación privada posterior |
|---|---|
| `0017_professional_roles_skills.sql` | `WELDOO_PROFILE_SKILLS_V21_ENABLED=true` |
| `0018_organisation_status_business_types.sql` | `WELDOO_ORGANISATION_PROFILE_V21_ENABLED=true` |

El nuevo `scripts/check-v21-target-schema.mjs` consulta únicamente metadatos; no lee perfiles ni imprime credenciales. Devuelve 2 si falta el contrato. Esa lectura no certifica el historial de migraciones, las políticas RLS ni los permisos de ejecución. Para revisarlos se incluye `src/db/checks/v21-release-preflight.sql`: solo contiene consultas y cuenta posibles propietarios de organización duplicados sin mostrar identidades.

Las variables de Preview deben revisarse en Vercel, ya que no se ha accedido a sus valores ni vinculado el proyecto mediante CLI:

- Variables públicas de Supabase y `NEXT_PUBLIC_APP_URL` correspondiente a Preview.
- `SUPABASE_SERVICE_ROLE_KEY`, únicamente en servidor.
- `SITE_PASSWORD` válido, manteniendo la protección de acceso.
- Ambas configuraciones v21 explícitamente `false` en la primera Preview.

La configuración local no se sube al paquete. Preview y Production tienen ámbitos de variables independientes. La contraseña de acceso al sitio y la autenticación de cuentas son controles distintos.

## Secuencia propuesta

1. Revisar el candidato y confirmar N02. Publicar primero una **Preview protegida**, con las dos configuraciones v21 desactivadas y las variables del entorno revisadas. Usar una rama de revisión o un despliegue Preview; evitar un push directo a `main`, que puede activar producción.
2. Validar en esa Preview acceso con contraseña, autenticación y retornos, Home, Network, Events, Jobs y Academy en escritorio y móvil. Revisar la lista de URLs permitidas de Supabase para esa Preview sin sustituir la URL de producción.
3. Antes de activar Perfil, identificar explícitamente la base de destino, revisar copia de seguridad, historial y resultado del SQL de preflight. Aplicar solo las migraciones que realmente falten, 0017 y después 0018. No reiniciar la base, repetir el esquema inicial ni cargar semillas.
4. Repetir preflight: comprobar columnas, funciones, ejecución autenticada, ausencia de ejecución anónima, RLS y duplicados. Validar guardado y permisos con las cuentas de profesional, empresa y centro destinadas a pruebas. Estas operaciones remotas requieren autorización y no se han realizado en esta preparación.
5. Activar cada configuración únicamente después de verificar su migración; volver a desplegar. Comprobar persistencia, lecturas y filtros con los tres roles, incluyendo acceso denegado a datos ajenos.
6. Proponer promoción a producción cuando la Preview, N02 y las pruebas reales estén validadas. La publicación en producción es un paso posterior.

Con las configuraciones desactivadas, la aplicación mantiene los campos anteriores; Role, Type of Welder e Inspection Methods de Network no están disponibles. La vista aislada de ejemplo permite revisar los seis grupos, pero no demuestra persistencia remota.

## Verificación del candidato

- Lint, tipos y build de producción correctos con Next 16.4.2.
- Acceso privado: seis pruebas automatizadas y prueba de navegador con rechazo de contraseña incorrecta, aceptación de la correcta y recuperación de la URL original.
- Perfil: esquemas, páginas de tres roles, 120 casos de páginas integradas y pruebas PostgreSQL temporales de guardado, permisos y actividad correctos.
- Network N01/N02: combinación OR/AND de seis grupos, valores personalizados, URL, compatibilidad, paginación de 1.205 coincidencias y pruebas PostgreSQL temporales correctas.
- Preflight SQL comprobado antes y después de 0017/0018 en PostgreSQL temporal.
- Navegador sobre build de producción: Home, Network, Events, Jobs, Academy y login responden 200 tras la contraseña; perfil privado exige login, API anónima responde 401 y health de desarrollo responde 404. Diálogo de filtros móvil correcto, sin errores de JavaScript ni intentos de escritura de la aplicación.
- Instalación limpia del candidato: `npm ci` y build correctos en una copia de las fuentes, sin archivos de entorno privados. Resultado y evidencias en el manifiesto del paquete local.

Las pruebas de PostgreSQL temporal no sustituyen las comprobaciones de Supabase/PostgREST en el entorno de destino. Las pruebas de navegador de esta preparación no crean publicaciones, conexiones, mensajes, perfiles ni candidaturas.

## Paquete local y reversión

El paquete se guarda fuera de la raíz Git, en `../.tmp/releases/2026-10-17-v21-n02/`. Contiene archivo de fuentes, manifiesto con huellas SHA-256, copias de las dos migraciones y preflight, y evidencias de validación sin credenciales. Se excluyen archivos de entorno privados, dependencias instaladas y builds.

Si la activación presenta problemas, desactivar la configuración correspondiente y volver a desplegar el código anterior o promover el deployment anterior. Conservar las columnas y declaraciones añadidas; esta preparación no incluye SQL destructivo de reversión. El código anterior ignora esos campos. Revisar compatibilidad del entorno antes de promover un deployment previo.

## Referencias oficiales

- [Entornos y despliegues Preview de Vercel](https://vercel.com/docs/deployments/environments).
- [Configuración vercel.json](https://vercel.com/docs/project-configuration/vercel-json), [versiones de Node.js](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) y [exclusiones de despliegue](https://vercel.com/docs/deployments/vercel-ignore).
- [Variables de entorno de Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables).
- [Migraciones de Supabase](https://supabase.com/docs/guides/deployment/database-migrations).
- [Avisos de seguridad de Next.js](https://github.com/vercel/next.js/security/advisories).
