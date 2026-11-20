# V23 P12 — Columna People you may know del perfil

Implementada y verificada en local.

Columna de 280 px a la derecha del perfil ajeno, cuatro profesionales de Network con avatar/iniciales, nombre y titular reales, Connect compartido y View all hacia /network. Excluye la identidad propia y el perfil visitado; no copia las cuatro personas fijas del ejemplo ni crea empleadores ficticios. No añade accesos extra al nombre ni a la fotografía.

Navegador del prototipo a 390 px confirmó que la columna sigue debajo del perfil; por eso se conserva en móvil en una única columna. La comprobación real detectó 7 px de desbordamiento de la rejilla implícita, corregidos con una pista explícita minmax(0,1fr). Comprobación final: viewport 390, documento 390; bloque visible. Desktop comprobado con viewport real 1440 y captura.

Dos pruebas nuevas cubren cuatro personas, exclusión de visitado, reutilización de Connect, View all y error sin personas inventadas; 120 casos existentes de páginas pasan. Build, TypeScript y lint correctos. View all navega efectivamente a Network; ninguna invitación enviada. [Captura](assets/v23-p12-profile-people-sidebar.jpg).

La referencia deja Connect de la columna sin efecto; se reutiliza el mismo flujo de conexión ya definido en el perfil y Network, sin una acción distinta.
