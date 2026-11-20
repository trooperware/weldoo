# V23 B03 — Menú de perfil y cierre de sesión

Estado: completada en local.

Se elimina My Activity del menú de escritorio, como en v23. Se conservan exactamente My profile, Settings y Log out. El texto bajo el nombre utiliza el titular real del perfil cuando está disponible, con el tipo de cuenta como alternativa. La ruta de actividad existente se conserva para compatibilidad; su integración dentro del perfil se aborda en AC01 y siguientes.

En navegador, sesión demo existente: menú con tres acciones exactas; My profile abre el perfil público correcto y cierra el menú; Settings abre su ruta y cierra el menú; Escape cierra y conserva el acceso al disparador; Log out completa el cierre real de sesión y lleva a Sign in. No se modifican perfiles, ajustes ni datos compartidos durante la prueba.

ESLint y revisión de espacios correctos. Evidencia: docs/assets/v23-b03/profile-menu.jpg. El drawer móvil se trata aparte en B04. Se verificará la compilación conjunta al completar ese ajuste.

Compilación conjunta B03/B04 completada correctamente, incluido TypeScript.
