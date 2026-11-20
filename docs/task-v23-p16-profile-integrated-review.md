# V23 P16 — Validación integrada de perfil y About

Revisión integrada terminada; pantalla completa pendiente de dependencias.

Pasada general V23: 86 comprobaciones pasan (casos unitarios y suites SQL consideradas como scripts); sin fallos. Además pasa una nueva prueba de migraciones 0036–0041 juntas, con fotografía, portada/posición, estado y listas profesionales en una misma base temporal. Home y Network leen los datos con los rollouts activados; se conservan datos base y el estado al retirar la portada.

También pasan suites SQL existentes de perfil integrado, competencias y organizaciones, 120 casos de páginas y 12 casos de Activity, navegación y privacidad, TypeScript, lint dirigido, diff y compilación. No se han aplicado migraciones ni activado flags en la base compartida.

Navegador: propietario Professional, Company/School visitados, About/Activity y seis pestañas propias, contactos y People you may know; 320/390/760/761/960/961/1440 sin desbordamiento; editores y estados de error probados en entorno aislado. Se restauran la referencia original y aplicación revisada, con tamaño normal de navegador.

Pendientes de cierre:
- P01/P04: editor parcial exacto de cabecera/About y empleador Company.
- P02/P03/P07/P08/P09: verificar/aplicar migraciones y habilitar guardado en destino.
- P05: chips/editores directos, Products del rol Sales Person y activación.
- P06: modal y campos faltantes de organización; activación.
- P10: finalización real de cursos en Academy.
- P11: activación de mutuals y acción del contador propio inconsistente en la referencia.
- P13: fuente y reglas de analítica para vistas y apariciones.

Por tanto no se comunica Perfil/About como pantalla completa al cliente. La autorización del usuario permite continuar con AC01 y mantener estos pendientes para revisión posterior.
