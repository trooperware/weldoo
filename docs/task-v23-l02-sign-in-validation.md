# V23 L02 — Campos, validación y retirada de Demo access de Sign in

Fecha: 23 de octubre de 2026. Estado: completada en local; sin publicar.

## Implementación

- Retirado por completo el bloque Demo access del formulario de acceso.
- Campos Email address y Password sin texto de ejemplo, como en el HTML original. Autocompletado `username` / `current-password`. Etiquetas separadas del enlace Forgot password y del control Show/Hide para que el nombre accesible de Password sea correcto.
- Estilos propios del formulario: campos de 42 px en escritorio y 52 px en móvil; botón de acceso de 54 px en móvil con fondo índigo. Se conserva el control Show/Hide del prototipo, con foco de teclado visible y estado accesible.
- Correo y contraseña controlados en el cliente para conservar la entrada al devolver un error. La contraseña no se recorta ni transforma. El correo se recorta y normaliza antes de validar su formato; antes se intentaba validar el texto con espacios sin recortarlo.
- Se conserva la validación real de servidor y los mensajes de campo existentes, asociados ahora a cada entrada mediante `aria-describedby` y `aria-invalid`. El formulario usa esa validación para evitar dos mensajes distintos del navegador y del servidor.
- Las credenciales rechazadas por Supabase muestran `Incorrect email or password.` debajo de los campos, con la presentación del prototipo. Se conserva el estado de carga y el bloqueo del botón durante el envío, la autenticación real y sus redirecciones existentes.

Archivos: `src/components/auth/sign-in-form.tsx`, `src/components/auth/sign-in-form.module.css`, `src/lib/validators/auth.ts`, `src/server/actions/auth.ts`. No se modificaron los componentes compartidos Input ni SubmitButton.

## Comprobaciones realizadas

1. Prototipo original abierto en navegador: envío vacío muestra `Incorrect email or password.`; Show cambia el tipo a texto y Hide vuelve a contraseña. En la aplicación se conserva la distinción ya existente entre errores de campos y rechazo de credenciales.
2. Envío vacío en la aplicación: errores visibles de correo y contraseña, con atributos accesibles asociados a los mensajes.
3. Correo mal formado y contraseña de prueba: error de correo; envío con Enter; la contraseña sigue disponible para el siguiente intento sin reescribirla. Show/Hide no envía el formulario.
4. Cuenta inexistente de prueba: rechazo real de Supabase, aviso bajo los campos, entrada conservada y botón habilitado de nuevo. Se observó `Signing in` y el botón deshabilitado mientras se esperaba la respuesta.
5. Corrección de los datos tras el rechazo: acceso real con la cuenta demo existente, correo en mayúsculas y espacios exteriores; llegada al feed con el perfil Demo User. Se cerró la sesión de prueba después.
6. Móvil a 390 px efectivos: campos de 52 px y fuente de 16 px, botón de 54 px con fondo índigo y sin sombra. Sin desbordamiento horizontal. Sin Demo access ni textos de ejemplo en los campos.
7. ESLint de los archivos afectados, TypeScript y compilación optimizada: correctos. La compilación optimizada se abrió en navegador y se verificaron también la retirada de Demo access y el envío vacío. Sin errores de consola en la pestaña final.
8. Cuatro pruebas de validación automatizadas correctas: correo copiado con espacios y mayúsculas, correos vacíos/mal formados, contraseña obligatoria sin imponer longitud de registro al acceso, y conservación exacta de espacios en la contraseña. Ejecución: `node --test scripts/test-v23-sign-in-validation.mjs`.

## Evidencias y alcance pendiente

Capturas en `docs/assets/v23-l02/`: estado inicial, error real de credenciales, móvil y `production-sign-in-desktop.jpg` como evidencia final. La revisión local queda en http://127.0.0.1:3207/auth/sign-in.

L02 cierra los campos y validación de Sign in. Registro/intereses (L03), proveedores y recuperación (L04/L05), alta por rol (L06), revisión móvil integrada (L07) y cierre de pantalla (L08) siguen pendientes. No se añadieron controles o acciones visibles. No se crearon cuentas ni enviaron correos, ni se publicó la aplicación.
