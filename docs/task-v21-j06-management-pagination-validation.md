> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J06 — Paginación del gestor y candidaturas de Jobs

Implementada en local, aceptación del usuario pendiente. Ambas listas se ordenan por fecha e ID descendentes, con 20 filas y una adicional para saber si existe siguiente página. Página acotada 1–9999, URL/recarga, Previous/Next/First page y recuperación de página vacía. El gestor carga por separado el elemento exacto de la empresa propia aunque esté fuera de la página actual; conserva editor/retorno al navegar. Seleccionar una oferta desplaza al editor. Las lecturas fallidas muestran aviso genérico y Retry conservando el contexto.

0031 añade índices para empresa/fecha/ID y candidaturas/fecha/ID y oferta/fecha/ID. Sin cambios de permisos, funciones o filas. Probada exclusivamente en PostgreSQL desechable, con preflight; aún no aplicada a la base RAM de revisión, que ejecuta las mismas consultas con los índices históricos. No migración remota. Offset acotado para esta fase; evaluar cursores y planes reales antes de pruebas de escala.

Pruebas test-v21-jobs-management-pagination.cjs: 51 ofertas/candidaturas con misma fecha, páginas disjuntas, límites, editor fuera de página, dato ajeno, vacío y preflight. El candidato conserva lectura de su propia candidatura según RLS; esto no autoriza la pantalla de empresa (guardia de rol/entidad en servidor). Regresión J04, lint y build correctos. Navegador: oferta seleccionada fuera de página3, retroceso a página2 con exactamente20 elementos conservando editor; candidaturas página9999 → First page, móvil390 sin desbordamiento. Capturas J06 en evidencias.

Continúa J07 — Campos y filtros técnicos de Jobs. Se mantienen pendientes salario con período explícito y cierre integrado antes de Academy.
