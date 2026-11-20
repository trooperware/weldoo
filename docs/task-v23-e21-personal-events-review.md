# V23 E21 — Validación completa de la gestión personal de Events

Revisión local finalizada el 24/10/2026. El bloque queda detenido por petición del usuario antes de V23 J01 para preparar conjuntamente el despliegue. Esta revisión no equivale a la entrega completa de Events: quedan dependencias funcionales y activaciones.

## Verificación realizada

- Pestaña Events: Created, Saved y Attending, separación de roles y ausencia de contadores de inscripción ficticios. Attending continúa indicando que las inscripciones no están disponibles.
- Edición del mismo evento, conservación de agenda y ponentes, error/reintento, cierre y devolución del foco; revisión móvil y escritorio documentada en E17–E20.
- Ocultar/mostrar con conservación del estado anterior y de la fecha de publicación. Editar mientras está oculto no publica el evento. Eliminación autorizada y retirada de guardados; la eliminación se prueba con datos aislados, sin borrar eventos reales.
- `test-v23-events-migrations-integrated-sql.cjs`: migraciones de agenda, fotos, compartir y visibilidad aplicadas conjuntamente sobre PostgreSQL local, con permisos, compatibilidad y comprobaciones previas de 0045/0046. Resultado correcto.
- `test-v21-events-integrated-sql.cjs`: regresión de tres roles, recuentos, paginación, privacidad, retirada y retorno contextual. Resultado correcto.
- Comprobación de tipos y revisión de espacios del diff correctas. Compilación de producción correcta en E20; E21 no modifica código de la aplicación.

Las pruebas de carga y almacenamiento de fotografías usan las rutas y políticas reales en un entorno aislado. La selección positiva mediante el selector nativo de archivos sigue pendiente de comprobación visual en el navegador de destino.

## Pendientes que afectan al despliegue

1. Inscripciones reales, Attending y recuentos de asistentes/plazas no implementados; Register/Join permanecen desactivados.
2. Creación/gestión actualmente restringidas a School. Falta creación Company, sala Weldoo, idioma Other y equivalencia del borrador mínimo del prototipo.
3. Activar únicamente tras verificar esquema y almacenamiento en destino: discovery, portada, contenido, programa, ubicación y plataforma; compartir en feed (0043), agenda (0044), fotos de ponentes (0045) y visibilidad (0046). Consultar los documentos individuales y sus comprobaciones previas.
4. La sincronización automática con Google/Outlook no está implementada; los enlaces y la exportación no deben presentarse como una suscripción.
5. Verificar selección/sustitución de foto, guardado y recarga con una cuenta de prueba en destino.

## Traspaso para preparar el despliegue

No se han aplicado migraciones remotas, cambiado indicadores compartidos ni desplegado. El repositorio contiene numerosos cambios previos de v21/v23 en main: revisar y concretar el conjunto que se incluirá antes de preparar una versión.

Siguiente trabajo acordado: revisar alcance y pendientes con el usuario, seleccionar el entorno de prueba, comprobar sus migraciones/configuración y preparar las pruebas de aceptación. V23 J01 no se ha iniciado. La pausa posterior a E21 queda fuera de la dedicación.
