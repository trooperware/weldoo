# V23 L07 — Adaptación móvil de acceso y registro

Estado: implementación local de Sign in/Create account completada. Las dependencias de Apple y onboarding de L05/L06 no se cierran aquí.

Se añade un layout de autenticación con viewport-fit=cover, sin bloquear el zoom, para que las áreas seguras ya previstas en el diseño se apliquen en dispositivos compatibles. Se igualan en móvil el margen derecho de contraseña (64 px) y el peso del botón de acceso con la referencia. El divisor usa el interlineado del prototipo.

Comprobado en navegador: Sign in a 320, 390, 430, 760 y 762 px, además de orientación horizontal de 843 × 390 px efectivos. Hasta 760 px: tarjeta del ancho completo, título 32 px, campos 52 px y botón 54 px; a 762 px vuelve la tarjeta 448 px, título 22 px y campos 42 px. Sin desbordamiento horizontal en ninguno.

Create account a 320 y 390 px mantiene nombre/apellidos en la misma fila, campos y botones sociales de 52 px y seis intereses de 40 px. Se conservan los controles existentes y las seis opciones exactas. No se incorpora Apple sin integración ni se modifican las altas pendientes de L06.

Evidencias en docs/assets/v23-l07/. Los tamaños son simulados en el navegador; no se ha comprobado un dispositivo iOS físico. El contenido de viewport se verificó en el DOM: width=device-width, initial-scale=1, viewport-fit=cover.

ESLint, TypeScript y compilación optimizada correctos. Al añadir el layout aparecieron inicialmente tipos de rutas generados de dos compilaciones distintas; al regenerarlos con la compilación final TypeScript pasó sin cambios de configuración. Se comprobó también en esa compilación viewport-fit=cover, contraseña con margen de 64 px y ausencia de desbordamiento. Evidencia: production-sign-in-mobile.jpg.
