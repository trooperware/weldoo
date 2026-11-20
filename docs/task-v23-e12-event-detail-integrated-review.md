# V23 E12 — Validación completa del detalle y las acciones de Events

Revisión integrada completada; no se declara el hito Detalle de Events completo por dependencias E06 (programa/fotos/inscritos y flags), E07 (inscripción real) y E09 (activación 0043). Save, menú/copia y envío a contactos quedan verificados; compartir al feed está implementado y probado en local, con flag apagado.

Corrección de navegación: la rama compatible del listado no pasaba returnTo al detalle y perdía búsqueda/tipo/mes. Ahora ambos enlaces de tarjeta conservan la selección completa; el reintento del listado también la conserva. Se añade regresión al script existente y se comprueba en navegador real Remote + Virtual + noviembre → detalle → Back to Events, con misma URL/campo/tipo al volver.

Conjunto de 124 pruebas: 123 pasan en la primera ejecución; una expectativa histórica seguía exigiendo la leyenda UTC retirada en E06. Se ajusta la expectativa de presentación manteniendo las comprobaciones de fechas estables en tres husos y se vuelve a ejecutar ese script con éxito, incluido el nuevo retorno contextual. No quedan fallos de esa ejecución sin resolver. Las pruebas cubren Activity/Network, Events, permisos, datos, Saved, reposts y compartición. Compilación/TypeScript, lint/diff check correctos.

Repasados los anchos del listado actual en la pestaña seleccionada y verificando innerWidth: 320/390/760/761/960/961/1440 sin desbordamiento; destacado en columna y resto filas hasta 760, todas columnas desde 761. El detalle móvil se verificó en E11 en nueve anchos, y los recorridos de envío/compartición con datos aislados en E09/E10. No se publican posts ni mensajes reales. Evidencia assets/v23-e12-event-return-filters.jpg. Viewport restaurado; servidor local actualizado.
