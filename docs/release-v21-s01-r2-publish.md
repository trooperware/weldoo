# Candidato v21 S01 r2 · 20/10/2026

Preparado desde el árbol local completo, incluidos archivos nuevos. No publicado, sin commit/push. Sustituye el paquete anterior solo para la publicación del frontend. Conserva las limitaciones y checklist de release-v21-s01-production-preparation.md.

## Estado de producción comunicado/comprobado

Usuario informa haber ejecutado 0029–0035. Se confirmaron por resultados pegados los 12 objetos de búsqueda/paginación y las 11 comprobaciones de protecciones/RLS/Academy. 0022–0028 tienen las comprobaciones descritas en el chat, con ajuste de permisos de can_manage_academy a authenticated=true/anon=false. Esto no equivale a auditoría completa de definiciones/políticas ni certifica 0017–0021. No repetir SQL automáticamente.

El dominio weldoo.vercel.app seguía mostrando Last deploy Sep 16, 2026 y composición antigua de Network. Usuario confirma despliegue antiguo. Publicar código nuevo es una operación separada de aplicar SQL.

## Cambio añadido en r2

Jobs consulta candidatura y guardado en paralelo en vez de en serie; conserva condiciones por rol, usuario y oferta. Reduce una dependencia de espera, sin cifras de mejora medidas y sin afirmar que explique toda la lentitud. No cambia permisos ni SQL.

Verificación: lint y build de producción correctos tras el cambio (56 páginas), diff check correcto; repetidas las pruebas S01 y 120 casos de perfiles. SQL/RLS no repetidas por dependencia temporal PGLite inaccesible (DNS); audit offline no sustituye revisión de seguridad actual.

## Publicar este código, no reconstruir el deployment antiguo

La máquina no tiene CLI Vercel disponible ni carpeta .vercel vinculada. No se ha iniciado sesión ni creado publicación. El paquete no contiene .env.local ni credenciales, dependencias instaladas o compilación local. Vercel debe compilarlo con sus variables.

1. Extraer weldoo-v21-s01-r2-source.tar.gz en una carpeta nueva. Abrir terminal dentro de weldoo-app extraído. Mantener la carpeta original del proyecto sin cambios.
2. Con acceso a Internet y Vercel CLI oficial disponible, ejecutar `vercel login` y `vercel link`. Seleccionar el equipo y el proyecto EXISTENTE que sirve weldoo.vercel.app; no crear otro. La configuración Root Directory del proyecto debe corresponder a la raíz de esta copia (contiene package.json), no a una subcarpeta inexistente.
3. Confirmar Node 24, npm ci, npm run build y variables Production. Revisar flags con la tabla del runbook; activar solo dependencias comprobadas. Los valores locales por defecto son false y no se copian al servidor. No usar secretos locales ni habilitar funcionalidades sin prerequisitos.
4. Para construir con configuración Production sin cambiar todavía el dominio público, ejecutar `vercel deploy --prod --skip-domain`. Revisar el URL devuelto, logs de compilación, fecha nueva del encabezado y checklist de las tres cuentas. Esta operación usa servicios de Production: no ejecutar pruebas destructivas ni crear datos sin autorización.
5. Tras validar el candidato, `vercel promote URL_DEL_DEPLOYMENT` publica ese deployment en los dominios del proyecto. Confirmar URL y proyecto antes de ejecutarlo. No repetir Redeploy sobre el artefacto antiguo ni promover otro deployment.
6. Verificar en weldoo.vercel.app fecha nueva, Network v21, Events, Jobs, Academy, My Activity y Settings. Medir primera carga y navegación posterior por sección. Guardar URL nueva y anterior para recuperación; comprobar compatibilidad del esquema antes de un rollback.

S01 y E14–E17 siguen pendientes de aceptación explícita. Settings futuros muestran Coming soon. Sin migraciones nuevas en r2; sin reactivar automatización ni empezar S02.

Documentación oficial: https://vercel.com/docs/cli/deploy y https://vercel.com/docs/cli/promote
