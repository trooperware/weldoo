# V23 P02 — Edición de fotografía y vista previa del avatar

Implementada y probada en local; activación de guardado pendiente. El perfil propio ofrece Change photo y el modal v23 Update profile photo, imagen actual/selección local, carga o arrastre, Cancel y Save photo. No hay botones adicionales ni subida al seleccionar. Rechaza formatos inválidos y archivos de más de 5 MB, conserva la selección ante error y la descarta al cancelar.

Nueva ruta POST /api/profile/photo: verifica sesión y miembro activo/completo, valida contenido real con Sharp, corrige orientación y prepara WebP de hasta 1024 px bajo el límite actual de 2 MB de avatars, admitiendo entradas de hasta 5 MB. Usa ruta aleatoria del propietario y no sobrescribe objetos. La migración local 0037 guarda avatar y logo de Company/School de forma atómica y no cambia otros campos. Ante fallo SQL conocido limpia solo el nuevo objeto; ante respuesta incierta conserva el objeto que podría estar referenciado.

Cinco pruebas HTTP con almacenamiento simulado pasan. Prueba PostgreSQL temporal con migración real: tres roles, campos ajenos conservados, rutas propias, invitado/inactivo y rollback conjunto ante rechazo de actualización. Los 120 casos de páginas siguen pasando; lint, diff check y build/TypeScript correctos.

Navegador: botón propio, Save desactivado inicialmente, PNG de prueba local, previsualización y Save habilitado; el servidor responde 409 porque WELDOO_PROFILE_PHOTO_V23_ENABLED no está activado y no sube nada a Storage. El borrador visual permanece; Cancel descarta y reapertura queda sin selección. No se cambia el avatar real. Migración 0037 y flag documentados, sin aplicar/configurar en la base compartida. Para cierre: verificar migración y habilitación en el destino y aceptar subida/recarga con titulares de los tres roles.

![Previsualización local](assets/v23-p02/avatar-preview.jpg)
