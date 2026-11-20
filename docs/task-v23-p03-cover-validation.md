# V23 P03 — Edición, posición y retirada de la portada

Implementada y probada en local; activación pendiente. El perfil propio incorpora Change cover photo y el modal Update cover photo con imagen, carga/arrastre, indicación de posición, Cancel, Save photo y Remove cuando existe portada guardada. El arrastre admite ambos ejes con sensibilidad y límites del prototipo; también admite flechas sin añadir botones. Selección y movimiento no suben archivos.

Ruta POST /api/profile/cover valida sesión, perfil, formato real, tamaño máximo 5 MB y coordenadas 0–100. Re-encode WebP y rutas nuevas por propietario. Reposicionar y retirar no suben ni borran objetos antiguos. La migración local 0038 guarda URL/x/y de forma atómica en perfil y Company/School; Remove limpia referencias y reinicia a 50/50. Posición se aplica tanto en cabecera como en la tarjeta Home. Con flag desactivado los lectores no piden columnas nuevas.

Cuatro pruebas HTTP pasan; la suite SQL temporal cubre tres roles, posición decimal, retirada, URL ajena, límites, invitado/inactivo, otros campos intactos y rollback. Seis pruebas de Home, incluidos posición y tres roles, pasan; 120 casos de páginas, lint, diff check, TypeScript y build correctos.

Navegador: selección PNG local habilita Save; arrastre real cambia de 50/50 a 54.2/52.8; el guardado protegido devuelve 409 sin subir a Storage, conserva previsualización y Cancel cierra. El camino de retirada de una portada existente se verifica en HTTP/SQL; no se retira una portada real. Posición y retirada persistidas en navegador quedan para aceptación tras activar 0038 y WELDOO_PROFILE_COVER_V23_ENABLED. Ninguna migración compartida aplicada.

![Posición de portada previsualizada](assets/v23-p03/cover-position-preview.jpg)

Durante P05 se completa además la comprobación visual de Remove: el componente real se abre con portada simulada en 3209, muestra Remove/Cancel/Save photo y cierra tras una respuesta de éxito simulada. Esto no sustituye la aceptación persistida ni modifica portadas reales.
