# V23 L03 — Campos y selección de intereses de Create account

Fecha: 23 de octubre de 2026. Estado: completada en local; sin publicar.

## Cambios

- Campos y textos del HTML original: First name / Ana, Last name / López, Email address / ana@example.com y Password / At least 8 characters. Nombre y apellidos permanecen en dos columnas también en móvil.
- Se conservan exactamente los seis intereses: Networking, Find a job, Hire talent, Learn & grow, Events y Mentorship. Networking aparece seleccionado inicialmente. Cada opción se puede activar o desactivar de forma independiente, incluida la última: el prototipo permite no seleccionar ninguna y la app antes impedía ese estado.
- Intereses agrupados semánticamente y con estado `aria-pressed`. Se pueden manejar con teclado, sin enviar el formulario. Estilos de las opciones igualados a la referencia: 30 px en escritorio y al menos 40 px en móvil.
- Show/Hide conserva el valor de contraseña y su estado accesible. Los errores se asocian a sus campos y los nombres, correo, contraseña e intereses se conservan al fallar la validación.
- Validación del correo después de recortar espacios exteriores y normalizar mayúsculas, igual que en L02. Se conservan las reglas existentes de contraseña, límites de longitud y nombres opcionales; no se añade confirmación de contraseña visible ni se obliga a elegir un interés.
- Se mantiene el envío existente de los intereses como metadatos de alta. Los controles móviles de este formulario tienen campos de 52 px, intereses de 40 px y botón de 54 px.

Archivos de implementación: `src/components/auth/sign-up-form.tsx`, `src/components/auth/sign-up-form.module.css` y el esquema de registro en `src/lib/validators/auth.ts`.

## Verificación

- Prototipo original abierto en navegador: confirmados textos de ejemplo, seis opciones y selección múltiple/vacía. Al desmarcar Networking quedan cero opciones activas; se pueden seleccionar Find a job y Events simultáneamente.
- Aplicación: confirmados cuatro campos visibles, las seis opciones exactas y Networking como selección inicial. Se activaron los seis intereses y se desactivaron todos, con resultado 6 y 0 respectivamente.
- Teclado: Espacio activa Find a job y Enter activa Events sin enviar el formulario. Estado seleccionado accesible y foco visible.
- Formulario con correo mal formado y contraseña corta: errores reales del servidor, sin llamada de alta al proveedor; se conservan Ana, López, el correo, la contraseña y ambos intereses seleccionados. Show/Hide pasa de password a text y vuelve a password.
- Escritorio: campos de 42 px y nombres en dos columnas. Móvil de 390 px efectivos: campos de 52 px, nombres de 165 px alineados en la misma fila e intereses de 40 px. A 320 px los nombres siguen en dos columnas de 130 px. Sin desbordamiento horizontal en ambos tamaños.
- Cuatro pruebas de L03 ejecutan el esquema y la acción de registro reales con un proveedor sustituido por un doble local: identidad normalizada e intereses en metadatos, selección vacía y nombres opcionales, bloqueo de llamadas al proveedor ante errores y límites de contraseña/confirmación/nombres. No crean cuentas ni envían correos.
- También se ejecutan las cuatro pruebas de L02 para verificar que el esquema de acceso se conserva. Comando: `node --test scripts/test-v23-sign-up.cjs scripts/test-v23-sign-in-validation.mjs`.
- ESLint, TypeScript y compilación optimizada: correctos. La compilación final se revisó además en navegador: permite desmarcar el último interés, mantiene los cuatro campos y conserva los estilos móviles de 390 px sin desbordamiento. Sin errores de consola en la pestaña final.

## Evidencias y alcance

Capturas en `docs/assets/v23-l03/`: errores conservando datos, móvil y `production-sign-up-desktop.jpg` como resultado final.

Se cierra L03 como campos e intereses. Proveedores (L04/L05), selección de tipo de perfil y roles (L06), revisión móvil integrada (L07) y validación completa de pantalla (L08) mantienen su estado pendiente. La aceptación de condiciones y el alta completa no se ejecutan en esta tarea: el envío correcto se verifica con un doble local del proveedor. La página de revisión local es http://127.0.0.1:3207/auth/sign-up. No se publica la aplicación.
