# V23 B04 — Drawer móvil y accesos a perfil, Marketplace y Settings

Estado: base disponible implementada y verificada; Marketplace pendiente de MK01.

Se retira My Activity del drawer móvil y se usa el titular real del perfil cuando existe. Los accesos disponibles son My profile, Settings y Log out, además del cierre del drawer. Marketplace se conectará cuando exista su pantalla en MK01; no se añade un enlace a una ruta inexistente. La anchura min(300px,85vw), fondo, modal y animación ya existentes coinciden con la referencia y se aprovechan.

Navegador con sesión demo existente: contenido correcto del drawer, cierre por botón y Escape, Settings y My profile a sus rutas reales, cierre al pasar al escritorio y cierre real de sesión por Log out. Se conserva la captura de foco, la restauración de desplazamiento y las áreas seguras existentes. No se modifican perfiles o preferencias durante la prueba.

Evidencia: docs/assets/v23-b04/mobile-profile-drawer.jpg. ESLint y revisión de espacios correctos; compilación conjunta B03/B04 verificada antes del cierre. El acceso Marketplace impide anunciar el drawer completo y queda registrado para revisión posterior.
