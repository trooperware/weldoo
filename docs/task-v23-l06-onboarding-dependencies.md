# V23 L06 — Selección del tipo de perfil y roles del registro

Estado: pendiente por dependencias; auditoría completada, sin sustitución del flujo existente.

## Referencia comprobada

En navegador, Create account conduce a tres tarjetas Professional, Company y School. Continue empieza deshabilitado y se activa tras seleccionar una tarjeta. Professional abre una segunda pantalla con los diez roles del catálogo existente, selección múltiple y Enter Weldoo; no obliga a escoger un rol. Company y School van directamente a Home según el controlador original. No hay campos de nombre de organización, nombre público, ubicación, titular profesional ni URL de avatar en esas dos pantallas.

## Diferencias que requieren definición y entorno

1. La implementación actual pide campos adicionales en onboarding. Su API y esquema de validación exigen organizationName para Company y School; la base de datos exige un nombre de organización de entre 2 y 160 caracteres. El registro v23 no recoge ese dato. Reproducir el prototipo sin más deja una alta imposible; rellenar con el nombre personal o con una organización inventada cambiaría datos y reglas no definidos por el usuario.
2. El catálogo de diez roles coincide con el prototipo. Su persistencia utiliza la columna professional_roles y la migración 0017, pero WELDOO_PROFILE_SKILLS_V21_ENABLED es false en el entorno actual. No se activa un despliegue de datos ni se marca el onboarding completo sin validar esa disponibilidad.

Queda pendiente resolver el origen del nombre de organización y habilitar/verificar la persistencia de roles en el entorno adecuado. Se conserva el flujo existente para no introducir pantallas sin salida ni datos ficticios. No se anuncia L06 como implementada. Evidencia: `docs/assets/v23-l06/prototype-professional-roles.jpg`.

Se continúa con L07 por instrucción del usuario de registrar los problemas y revisarlos después.
