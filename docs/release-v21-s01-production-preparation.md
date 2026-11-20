# Preparación de producción · Weldoo v21 · 20/10/2026

**Candidato preparado; producción sin modificar.** Destino confirmado por el usuario: Producción. Indica más de un mes sin ejecutar SQL; el último número aplicado sigue sin confirmar. Las 19 migraciones 0017–0035 son candidatas, NO una lista demostrada de pendientes. Esta guía sustituye para este candidato la preparación antigua de N02.

## 1. Identificar el estado antes de tocar producción

1. Confirmar en Vercel y Supabase que el proyecto es el de producción. No copiar credenciales al chat ni a este paquete.
2. Ejecutar `src/db/checks/v21-production-inventory.sql` en el SQL Editor del destino: transacción de solo lectura, catálogos de columnas, funciones, índices, restricciones, triggers, RLS, permisos y publicaciones. Exportar todos los resultados para contrastarlos con los archivos. No contiene datos de miembros. Incluye al final dos consultas opcionales, de historial y configuración del bucket, que se ejecutan aparte cuando existen sus tablas.
3. Revisar también 0001–0016: la antigüedad por sí sola no demuestra que estén aplicadas. No repetirlas sobre tablas existentes. Si hay objetos parciales, detener ese bloque y reconciliarlo; no ignorar errores ni añadir IF NOT EXISTS para esconder diferencias.
4. La presencia de objetos no acredita una migración completa. Especial atención a 0020 y 0021, que reemplazan funciones existentes; comparar cuerpos, grants, triggers y RLS. Registrar por archivo: aplicada íntegramente / pendiente confirmada / parcial o desconocida.
5. Confirmar copia de seguridad recuperable y procedimiento de restauración, responsable de aplicación y ventana de cambios. Obtener la lista final de SQL antes de ejecutar.

## 2. Orden de SQL candidato

Aplicar **solo los pendientes confirmados**, en el orden numérico inferior. Conservar los límites de transacción de cada archivo; no hay un SQL combinado de ejecución automática. Registrar archivo, SHA-256, hora y resultado. Detenerse ante cualquier error.

| Orden | Archivo |
|---|---|
| 0017 | `0017_professional_roles_skills.sql` |
| 0018 | `0018_organisation_status_business_types.sql` |
| 0019 | `0019_network_mutual_connections.sql` |
| 0020 | `0020_direct_message_continuity.sql` |
| 0021 | `0021_network_mutual_member_identity.sql` |
| 0022 | `0022_events_discovery.sql` |
| 0023 | `0023_academy_management_access.sql` |
| 0024 | `0024_event_covers.sql` |
| 0025 | `0025_event_audience_expectations.sql` |
| 0026 | `0026_event_agenda_speakers.sql` |
| 0027 | `0027_event_address.sql` |
| 0028 | `0028_event_platform.sql` |
| 0029 | `0029_jobs_discovery.sql` |
| 0030 | `0030_jobs_management_access.sql` |
| 0031 | `0031_jobs_management_pagination.sql` |
| 0032 | `0032_jobs_technical_requirements.sql` |
| 0033 | `0033_jobs_salary_period.sql` |
| 0034 | `0034_academy_discovery.sql` |
| 0035 | `0035_academy_management_pagination.sql` |

Dependencias: 0017/0018 amplían perfiles; 0019 y 0021 forman la versión final de contactos en común; 0020 modifica continuidad y permisos de mensajes. 0023 cambia acceso/propiedad de Academy y es requisito de 0024; 0024 crea el bucket privado event-covers y sus políticas. 0025–0028 amplían Events. 0029 requiere los campos históricos de 0009; 0030 cambia permisos de Jobs; 0031 añade índices de gestión; 0032 amplía el filtro técnico; 0033 depende de él. 0034 amplía Academy y 0035 sus índices. Las búsquedas usan pg_trgm: comprobar extensión y requisitos en los propios archivos.

Los archivos `src/db/checks/*preflight.sql` se ejecutan según su cabecera y dependencias: varios consultan columnas nuevas, por lo que no son seguros antes de aplicar su migración. Usarlos como comprobación de cada bloque una vez reconciliado/aplicado, junto con el inventario final. No ejecutar seeds, db reset ni datos de demostración en producción.

El repositorio usa `src/db/migrations/0001…0035`, no la estructura habitual timestamp de Supabase CLI. No ejecutar db push sin reconciliar primero directorio e historial real; tampoco registrar manualmente como aplicada una migración no comprobada. Usar el mecanismo del proyecto de destino con un solo operador.

## 3. Configuración y publicación

Mantener los valores actuales de las variables de producción, registrar los flags antes del cambio y comprobar URL de Supabase, URL pública y callbacks de autenticación/LinkedIn. No usar .env.local como fuente automática de producción. Node 24.x, instalación npm ci, compilación npm run build; Vercel no aplica estas migraciones durante el build.

| SQL íntegro necesario | Flag (prefijo WELDOO_, sufijo _V21_ENABLED) |
|---|---|
| 0017 | `PROFILE_SKILLS` |
| 0018 | `ORGANISATION_PROFILE` |
| 0019 + 0021 | `NETWORK_MUTUALS` |
| 0022 | `EVENTS_DISCOVERY` |
| 0023 + 0024 | `EVENT_COVERS` |
| 0025 | `EVENT_CONTENT` |
| 0026 | `EVENT_PROGRAM` |
| 0027 | `EVENT_LOCATION` |
| 0028 | `EVENT_PLATFORM` |
| 0029 | `JOBS_DISCOVERY` |
| 0032 + 0029 | `JOBS_TECHNICAL` |
| 0033 + 0032 | `JOBS_SALARY` |
| 0034 | `ACADEMY_DISCOVERY` |

El flag de salario requiere también el técnico. Activar flags únicamente tras comprobar su bloque SQL y la aplicación del candidato en un destino de prueba equivalente; después configurar el despliegue de producción y verificar. **Flags apagados no garantizan compatibilidad total:** 0020, 0023 y 0030 modifican permisos/continuidad sin flag; los índices y políticas tampoco se deshacen al apagarlo.

Preparar primero una Preview con el mismo candidato contra una base aislada equivalente, sin apuntar pruebas de escritura a producción. Ejecutar instalación reproducible y revisar el diff completo incluyendo archivos nuevos; el árbol contiene trabajo sin commit. El archivo de fuentes adjunto no es un commit ni una publicación automática. No activar un push a main hasta revisar cómo lo publica Vercel.

Si falla el despliegue, detener activación, restaurar flags previos y valorar volver al artefacto anterior únicamente tras comprobar compatibilidad con el esquema nuevo. No borrar columnas/buckets ni revertir políticas a ciegas. Los cambios de esquema/permisos necesitan una corrección específica o restauración planificada; el rollback de frontend no los revierte.

## 4. Tareas y validaciones de salida

| Bloque | Estado humano | Comprobar para producción |
|---|---|---|
| Network / People N01–N11 | Cierre N11 validado; N02/N05 sin confirmación individual conservada | Búsqueda, filtros, responsive, conexiones/identidad empresa-centro, contactos en común y continuidad People→Message; dos usuarios reales con permisos distintos |
| Events E01–E13 | Validadas; E05 sin confirmación individual conservada, cierres posteriores realizados | Filtros/calendario, detalle/guardados/interés, gestión solo centro/propietario, borrador oculto, cubierta privada y errores |
| Events E14–E17 | Implementadas en local; falta aceptación explícita | Revisar entregas y contraste del bloque final: E14 plataforma virtual, E15 compartir/copiar enlace, E16 exportación al calendario y E17 cierre integrado; no convertir autorización de trabajo continuo en aceptación |
| Jobs J01–J09 | Conjunto validado | Filtros técnicos/salario, paginación, guardados, candidaturas profesional, gestión empresa y prohibición entre empresas |
| Academy A01–A06 | Validadas | Catálogo/búsqueda/filtros, detalle, interés/guardados, Courses personal, gestión centro, ocultación de borradores y paginación |
| My Activity M01 | Validada | Posts/Comments/Reactions/Saved, contexto y enlaces propios para los tres roles |
| Settings S01 | Implementada; pendiente de tu validación | Cinco apartados, navegación/recarga, Account real, enlaces según rol, responsive y controles de sesión |
| Home y perfiles / H08, P05 | Revisiones locales; comprobaciones reales pendientes | Tres roles, fotos/Storage, autenticación/callbacks, permisos de perfiles y contadores/notificaciones/mensajes entre dos cuentas; teléfono físico |

No probar Reset/Delete de Settings en cuentas reales. Las secciones futuras de Settings muestran Coming soon: S02 y siguientes no están implementadas. Invitaciones, Video Preview y compartir/repost del feed no deben presentarse como funcionalidades terminadas. Tampoco matrículas, lecciones, progreso, certificados o pagos de Academy fuera de alcance.

Para cada fila: registrar URL, rol, resultado, evidencia y responsable. Separar aprobación visual del usuario de comprobación técnica de RLS/PostgREST/Storage/realtime. Pruebas de escritura solo en cuentas y datos de prueba autorizados; este trabajo de preparación no las ejecuta en producción. No certificar escalabilidad con fixtures pequeños: revisar planes y paginación con volúmenes representativos en entorno aislado.

## 5. Verificación de este candidato

Resultados actuales y limitaciones en `release-v21-s01-production-checks.md`. La consulta de inventario todavía debe ejecutarse y revisarse en el destino. Quedan como condiciones de salida: lista real de SQL pendientes, copia recuperable, aceptación de S01/E14–E17 o decisión expresa de alcance, y pruebas de servicios/permisos reales.

## Referencias

- [Supabase: migraciones e historial](https://supabase.com/docs/guides/deployment/database-migrations).
- [Vercel: entornos de despliegue](https://vercel.com/docs/deployments/environments).
