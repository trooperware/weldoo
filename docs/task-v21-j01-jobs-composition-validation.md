> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J01 — Composición, tarjetas y navegación de Jobs

Implementada en local, pendiente de revisión del usuario. Capçalera Jobs sin país fijo, salario real u omisión explícita por tarjeta, títulos largos ajustables y filtros con controles de 44 px. Las tarjetas seleccionan `?job=ID` conservando filtros, detalle lateral en escritorio y retorno al listado en móvil. Alturas/posición usan la cabecera real; identificadores seleccionados inválidos se ignoran. Error de lectura permite reintentar manteniendo filtros. Búsqueda reestablece su valor al navegar.

Build correcto. Navegador: selección y retorno a 390 px, captura de listado y detalle. La base de prueba inicial no incluía la migración histórica 0009: se preparó una nueva copia completa en 3185 y se mantuvo intacta la anterior. Ninguna migración o dato remoto se ha modificado. J02 resolverá búsqueda/paginación, J03 las acciones de detalle. Los códigos son unidades nuevas de seguimiento, no títulos del changelog.
