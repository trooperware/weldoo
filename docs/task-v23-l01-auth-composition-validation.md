# V23 L01 — Composición y navegación de Sign in y Create account

Fecha: 23 de octubre de 2026. Estado: completada en local; sin publicar.

## Alcance implementado

Se conserva la tarjeta de 448 px en escritorio y se igualan los espaciados de logotipo, pestañas y títulos con el prototipo original. Se incorporan los dos fondos radiales decorativos. Hasta 760 px, la composición ocupa el ancho de pantalla, con fondo blanco, pestañas segmentadas, títulos de 32 px y separación para las áreas seguras del dispositivo. El logotipo de estas dos pantallas carece de acción, como en la referencia.

Las pestañas mantienen las rutas existentes y exponen la página activa mediante `aria-current`. Funcionan los dos enlaces de texto entre acceso y registro y la vuelta mediante el historial. Los estilos específicos se limitan a las tarjetas con `activeTab`, para conservar la recuperación de contraseña.

Archivos de implementación: `src/components/auth/auth-card.tsx` y `src/components/auth/auth-card.module.css`.

## Verificación

- HTML original v23 abierto en navegador; se compararon el ancho de tarjeta, la tipografía y las pestañas. En móvil se conservaron los márgenes de las pestañas que efectivamente aparecen en el prototipo.
- Aplicación comprobada como visitante después de cerrar una sesión demo preexistente. Se mantuvo la protección de acceso privado del entorno.
- Escritorio: tarjeta de 448 px y título de 22 px, con pestaña activa correcta.
- Móvil a 390 × 844 px efectivos: tarjeta de 390 px, fondo blanco, título de 32 px, pestañas de 140 px y sin desbordamiento horizontal.
- Límite: a 760 px sigue la composición móvil; a 762 px vuelve la tarjeta de escritorio de 448 px y título de 22 px.
- Navegación verificada por pestañas, enlaces de texto y botón Atrás. Recuperación de contraseña conserva su título, formulario y enlace de regreso.
- ESLint del componente: correcto. TypeScript sin emisión: correcto. Compilación optimizada completa: correcta.
- La compilación optimizada también se abrió en navegador, confirmando dimensiones y estilos de escritorio y móvil. Sin errores de consola en esa pestaña.

## Evidencia y límites

Capturas en `docs/assets/v23-l01/`. La captura final es `production-sign-up-desktop.jpg`.

L01 cierra composición y navegación, no la pantalla completa de acceso y registro. Permanecen para sus tareas los campos, Demo access (L02), intereses (L03), proveedores y recuperación funcional (L04/L05), alta por rol (L06), los detalles móviles de los controles (L07) y la validación integrada (L08). No se enviaron formularios de alta, correos de recuperación ni autorizaciones de proveedores para validar esta tarea visual. El entorno local no constituye una publicación al cliente.
