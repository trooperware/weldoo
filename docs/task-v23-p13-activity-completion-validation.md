# V23 P13 — Contadores de actividad y Complete your profile

Presentación implementada; analítica pendiente.

Propietario de los tres tipos dispone de Your activity y Complete your profile en columna de 280 px y debajo del contenido en móvil. Your activity conserva Profile views, Search appearances, Connections y Post views. Solo Connections tiene fuente persistente: lectura accepted filtrada por propietario, compartida por caché de render con la cabecera. Un fallo queda desconocido, nunca cero. Las otras métricas muestran —: no existe fuente de vistas ni apariciones.

Cuatro pasos sin botones añadidos: Add a profile photo, Describe your experience, Add certifications y Set your availability. Los estados se derivan de foto, About/historial, titulaciones/certificaciones declaradas y estado guardado; sin dos pasos completados por defecto. Organización usa solo sus datos disponibles y no fabrica certificaciones.

Se retira PublicProfileStatsCard de los tres perfiles visitados: buildProfileStats de la v23 retorna vacío, confirmado en código y navegador de referencia. No se mantienen las métricas extra de v21.

Dos pruebas nuevas de completitud/markup, dos de conexiones y 120 casos de páginas pasan. TypeScript, lint dirigido y build correctos. Vista aislada comprobada en navegador. [Captura](assets/v23-p13-isolated-owner-sidebar.jpg).

Pendiente definir y persistir eventos de vista/aparición y sus reglas de agregación para obtener los otros tres valores. No se sustituyen vistas por cantidad de publicaciones ni se copian 248/1.2k/3.4k de la muestra.
