# V23 E09 — Compartir un evento en el feed con comentario opcional

Implementado en local; activación pendiente de migración 0043 y WELDOO_EVENT_FEED_SHARING_V23_ENABLED. No se aplica ninguna migración remota ni se publica una prueba real.

Share in feed abre el modal de referencia con identidad propia, comentario opcional, tarjeta del evento y Cancel/Share. La publicación guarda una relación con el evento publicado; Home y Activity la hidratan con lecturas agrupadas y muestran título, tipo, fecha, lugar, precio y portada cuando está disponible. El vínculo abre el evento. No se guarda una copia de contenido que siga visible tras retirar el evento: se muestra Event unavailable. El borrado de la publicación limpia la relación.

La RPC es security invoker y RLS comprueba autor, perfil activo/completado y evento publicado. Publicación y relación son atómicas. UUID de petición estable: reintentar devuelve la misma publicación y no cambia el comentario anterior. Una petición que colisiona con una publicación existente no la modifica. El formulario conserva comentario/tarjeta tras error; después de intentar enviar se mantiene el texto de esa petición para que el reintento sea consistente. Confirmación solo con recibo del servidor.

Pruebas: PostgreSQL real para los tres roles, comentario vacío/con texto, reintento sin duplicados ni sobrescrituras, privacidad, invitados/inactivos, curso/borrador/autor ajeno, límites, flags, retirada y borrado. Preflight 0043 verificado. Cuatro scripts de regresión pasan: acciones de eventos, Saved, reposts y nueva compartición. Compilación, TypeScript, lint y diff check correctos.

Navegador aislado: modal coincide con la referencia, error 503 conserva texto, reintento genera una sola publicación con tarjeta; comentario vacío permite compartir y Cancel no publica. Verificado también en móvil 390px. Se corrige un dato incompleto del fixture de prueba que provocó un error al renderizar; no era un fallo de producción. Evidencias assets/v23-e09-shared-event-feed.jpg y assets/v23-e09-event-composer-mobile.jpg. Restaurado viewport. El menú del servidor real mantiene la opción desactivada hasta activar el modelo.
