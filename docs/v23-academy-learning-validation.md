# V23 A10–A16 — Aprendizaje

Validado en desarrollo local el 24 de octubre de 2026. Sin despliegue remoto.

- Índice de capítulos plegable, selección de lección, siguiente lección y primera pendiente al volver al curso.
- Texto con formato saneado en servidor; vídeo embebido o nativo sin reproducción automática; imágenes y combinaciones izquierda/derecha. Vídeo de prueba reproducido hasta el final.
- Quiz: selección individual, respuesta incompleta, resultado incorrecto y reintento correcto. Submit answers conserva la posibilidad de corregir.
- Progreso privado por curso/usuario/lección. Marcar y desmarcar persisten; inscripción única al primer avance. El servidor exige todas las respuestas correctas para completar una lección con quiz. Marcar vídeo como visto completa su lección cuando se han marcado todos sus vídeos; si contiene quiz, sigue siendo necesario resolverlo.
- 100% muestra la finalización; desmarcar una lección retira el bloque. La descarga de certificado está desactivada: emisor y condiciones pendientes de definición (A14 parcial). No hay acreditaciones ficticias ni certificados emitidos.
- Navegador: 320/768 px sin desbordamiento, selección enfoca título y desplaza a contenido, imágenes apiladas en móvil, controles accesibles.
- Pruebas: contenido malicioso/URLs, quiz, SQL curriculum publicado/draft/propietario, SQL progreso privado/idempotencia/quiz en servidor, ESLint/TypeScript y compilación completa (69 páginas estáticas y rutas dinámicas) correctos.

Migraciones nuevas locales: 0060 (currículo), 0061 (progreso). Dependencia nueva sanitize-html para renderizar texto con formato. Creación/edición del currículo continúa en A17–A27. A14 no se contabiliza como tarea completamente cerrada.
