# Home — Share: Enviar publicación a un contacto — 20/10/2026

Implementat localment, pendent validació de l'usuari abans de la següent tasca. Repost validat per l'usuari. Sense desplegament, SQL remot, correus ni missatges reals. Aquesta tasca no necessita nova migració;0036 de Repost continua pendent al backend real.

## Funcionalitat

Share inclou Copy link i Send to contact per membres autenticats. Visitant conserva Copy link. Modal segons referència HTML: cerca, checkbox, avatar/identitat, selecció múltiple, Cancel i Send. S'afegeix previsualització del post, recompte i xips de selecció que persisteixen entre cerques; contactes paginats20, màxim8destinataris per enviament. Només connexions acceptades amb perfil actiu/complet. No s'inventa presència online ni es presenten converses antigues com a contactes encara elegibles.

GET share carrega només publicacions publicades i visibles sota RLS. POST valida perfil, UUID, llista única1–8 i tots els contactes abans d'enviar. Reutilitza sendDirectMessage/send_direct_message i la comprovació de connexió a cada lliurament; cap service role, nou permís o creació en obrir/cancel·lar el modal.

El missatge desa «Shared a post: /posts/UUID», enllaç intern canònic sense snapshot del cos, autor o fotos. Message reconeix només aquest format estricte; carrega previews en lots màxim100 sota sessió/RLS i identitat real, mostra targeta amb text/imatge i enllaç al detall. Retirada del post elimina contingut de preview a la següent recàrrega; mostra Original post unavailable. La llista de converses mostra Shared a post. Realtime utilitza el mateix canal existent de messages, sense nova subscripció ni SQL; no s'ha certificat lliurament realtime en aquesta tasca.

Enviament múltiple no atòmic: es validen tots primer, però una retirada de connexió/error durant el procés pot deixar resultats parcials. Es mostra sent/not_sent/unconfirmed per destinatari, s'atura la resta al primer error i es bloqueja un nou enviament dins del mateix modal. No hi ha retry automàtic. Davant error de xarxa: comprovar Message abans de repetir. No s'afirma exact-once/idempotència entre reobertures manuals.

## Proves

scripts/test-v21-post-send-contact.cjs executa endpoints/consultes reals contra PGlite/PostgreSQL temporal amb RLS i SQL de missatgeria existents. Passen professional/empresa/centre, targeta a inbox del destinatari, enviament múltiple, cerca/paginació20+1, límit8, llista buida/duplicada, propi/pendent/rebutjat/inactiu, visitant401, absència d'escriptures si falla prevalidació, original retirat404/previewoculta, patró d'URL extern rebutjat i error incert que atura següent destinatari.

Navegador aïllat3208: cerca sense resultats conserva contacte seleccionat; selecció de Local connected i Local welding company; enviament de dos missatges amb estat Sent; Message real mostra targeta/autor/text/imatge; pàgina de recepció Local connected conserva missatge després de recàrrega. Mòbil384CSS: scrollWidth=innerWidth, modal i controls visibles, viewport restaurat. Evidències v21-send-contact-mobile.png, v21-send-contact-sent.png i v21-shared-post-message.png. Lint, TypeScript/build correctes i diff check.

## Validar

http://127.0.0.1:3208/ → Share → Send to contact → seleccionar contactes ficticis → Send → View Messages. També enllaç Missatges rebuts del contacte per comprovar recepció de Local connected. La base és temporal en memòria, només loopback; no usa credencials Supabase. El visor copia components, endpoints i consultes reals i substitueix el client de dades per adaptador SQL de proves. Canal realtime desactivat al visor; no prova xarxa/PostgREST ni missatges a usuaris reals. Altres accions fora d'aquesta tasca no estan preparades com a proves completes al visor.

Sandbox /private/tmp/weldoo-share-sandbox, paquet PGlite /private/tmp/weldoo-repost-validation. API de missatgeria al visor actua com a Local professional; /received és lectura de Local connected. Cap selector de rol d'aquest visor existeix al codi de producció. Home integrada3206 també conté l'opció, però envia a la base real si es prem Send: fer la validació d'enviament a3208.

Producció continua a r3; Share/Repost nous no desplegats. No s'inicia Fotos sense text fins validació.
