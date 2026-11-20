# V23 L08 — Validación completa de las pantallas de acceso y registro

Estado: revisión integrada realizada; cierre de pantalla pendiente por L05/L06 y aceptación externa de L04.

Las 17 pruebas de L02-L04 pasan juntas sobre la implementación final. La compilación optimizada y TypeScript pasaron en L07. En navegador se verificaron también los accesos anónimos: /onboarding vuelve a Sign in conservando /onboarding y /auth/reset-password vuelve a Sign in sin permitir un cambio de credencial anónimo.

Sign in expone Google, LinkedIn, Show y Sign in, con Email address, Password y Forgot password, además de los enlaces de cambio de pestaña. Sin Demo access ni controles añadidos. Create account tiene cuatro campos, Google/LinkedIn, Show, las seis opciones exactas y Create account. No hay confirmación visible de contraseña ni intereses obligatorios inventados.

| Parte | Resultado |
| --- | --- |
| L01 composición y navegación | Implementada en local |
| L02 campos y acceso real por contraseña | Implementada y verificada |
| L03 campos/intereses de registro | Implementada; envío válido verificado con proveedor sustituido por doble |
| L04 proveedores y recuperación | Arranque real, retornos y pruebas internas verificados; aceptación final externa pendiente |
| L05 Apple móvil | Pendiente: sin acción definida y proveedor deshabilitado |
| L06 tipo de perfil y roles | Pendiente: origen de nombre de organización y persistencia de roles |
| L07 adaptación móvil de las dos tarjetas | Verificada a 320–760 px, límite y horizontal; dispositivo iOS físico no probado |

No se anuncia al cliente que acceso y registro estén completamente terminados. Las pruebas existentes se aprovechan y no se ocultan las dependencias. Por instrucción del usuario, se continúa con cabecera y navegación, manteniendo los pendientes en v23-pending-items.md.
