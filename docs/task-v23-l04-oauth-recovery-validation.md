# V23 L04 — Accesos Google, LinkedIn y Forgot password

Fecha: 23 de octubre de 2026. Estado: implementación local completada; aceptación externa de proveedores pendiente.

## Cambios y verificaciones

Los dos botones sociales se presentan en las dos columnas del prototipo, también en móvil (52 px de alto, radio de 14 px). Se conserva el comportamiento real existente de Supabase. Los retornos de error y cancelación guardan la pestaña de origen Sign in / Create account y el destino solicitado. Las pestañas y los enlaces de texto conservan ese destino.

El navegador detectó un fallo real del servidor local: Next normaliza request.url a localhost y el callback perdía el dominio 127.0.0.1 y su cookie de acceso privado. Los callbacks y el arranque OAuth ahora conservan el Host de la petición, igual que la protección privada existente. Las rutas de retorno también rechazan barras invertidas y caracteres de control para evitar destinos externos. No se modifica la protección privada ni se amplían permisos de proveedores.

Forgot password conserva la ruta y el formulario existentes. La validación de correo normaliza espacios exteriores y mayúsculas; los errores están asociados a la entrada y el valor se conserva tras un fallo. La recuperación y actualización de contraseña se comprueban con proveedores sustituidos por dobles de prueba, sin enviar correos ni cambiar credenciales reales.

## Evidencia

- Configuración pública del proyecto consultada: Google y LinkedIn habilitados; correo habilitado. Sin cambios de configuración.
- Arranque real mediante la ruta local: ambos devuelven 307, crean cookie PKCE y usan callback en 127.0.0.1. Siguiendo solo la redirección de Supabase, sin autenticarse, Google devuelve 302 hacia accounts.google.com y LinkedIn devuelve 302 hacia api.linkedin.com.
- Navegador: cancelación de OAuth desde registro vuelve a Create account con aviso visible y redirectTo=/jobs; pasar a Sign in conserva /jobs. El enlace Forgot password abre la recuperación y el envío vacío muestra el error de correo.
- Nueve pruebas nuevas: arranque de ambos proveedores y cookie PKCE, proveedor inválido sin llamada externa, errores/cancelación por origen, error de verificador frente al caso heredado de confirmación de correo, destinos de usuario nuevo/existente/recuperación/importación, rechazo de retornos externos, recuperación y límite de envíos, actualización de contraseña sustituida por doble y conservación del Host local.
- Se conservan las ocho pruebas de L02/L03. Comando: `node --test scripts/test-v23-auth-providers.cjs scripts/test-v23-sign-up.cjs scripts/test-v23-sign-in-validation.mjs`.
- Capturas: `docs/assets/v23-l04/oauth-cancel-sign-up.jpg` y `recovery-validation.jpg`.

ESLint, TypeScript y compilación optimizada: correctos. La compilación final conserva el retorno a registro en 127.0.0.1 y los dos botones sociales de 52 px en la misma fila móvil. Evidencia final: `docs/assets/v23-l04/production-oauth-return.jpg`.

## Límite de aceptación externa

No se ha completado el inicio de sesión final con una cuenta de Google o LinkedIn en sus páginas, ni enviado un correo de recuperación o cambiado una contraseña real. El arranque, los retornos y los resultados internos están verificados; la aceptación de cada integración externa queda pendiente y no se anuncia acceso/registro completo al cliente. No se añaden controles ausentes del prototipo. Apple se trata aparte en L05.
