# Home — Share: copiar enlace — 20/10/2026

Implementado en local, pendiente aceptación del usuario. Sin deployment, SQL ni escrituras de contenido. Referencia: HTMLv21, barra Share, menú blanco redondeado Copy link con icono y confirmación Link copied to clipboard. El navegador bloquea file://; referencia leída del archivo local, no comparación de capturas del prototipo renderizado.

PostShare compartido por tarjetas Home/Activity/detalle; disponible también en lectura pública. Portal evita corte por overflow de la tarjeta; posición limitada al viewport, cierre fuera/Escape/scroll/resize, foco en Copy link y retorno al botón al cerrar. Clipboard API con confirmación temporal3s y enlace seleccionable si falla. Share ocupa cuarta posición conservando Like/Comment/Save existentes; Repost y Send to contact quedan fuera de esta tarea.

Enlace absoluto al origen actual /posts/UUID: página independiente para evitar depender de la página cargada del feed. Validación UUID, filtro published, cliente Supabase de sesión con RLS, presentación hidratada común y Back to feed. No copia snapshots ni cambia permisos.

Verificación: lint y build de producción correctos (ruta posts incluida). Navegador local Demo User: menú abre, Copy link completa con confirmación, detalle directo245e0f1c-8443-4ce9-9572-45f53b326bfc muestra Beach basket; Escape cierra menú; móvil384px sin desbordamiento y menú visible. Enlace malformado e ID válido inexistente devuelven404. No se publican ni modifican posts. Lectura de clipboard del navegador no devolvió texto utilizable: se verifica éxito de API/confirmación y ruta directa por separado, no contenido del clipboard del sistema. Fallback manual implementado pero no forzado mediante automatización. Evidencia v21-share-copy-local-mobile.png.

Validar en http://127.0.0.1:3206/ → Share → Copy link → pegar en otra pestaña. Servidor local limitado127.0.0.1, sin contraseña Site Access solo en este proceso. Producción no cambia. Esperar validación antes de Repost.
