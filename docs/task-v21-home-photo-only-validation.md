# Home — Publicaciones de fotos sin texto — 20/10/2026

Implementat en local, pendent acceptació de l'usuari. Enviar a contacte validat per l'usuari. No avançar a la següent tasca fins validació.

## Canvi

Photo → seleccionar una o més fotos → Next → Post funciona amb text buit o espais. Manté comptador1000, màxim12fotos, formats i5MBperfoto existents. Mode text continua exigint contingut; vídeo segueix només preview. No canvia l'ordre de fotos ni el carrusel.

postSchema valida conjuntament text i imatges, tant POST com PATCH. No permet post completament buit ni retirar l'última foto sense deixar text. Una URL de foto invàlida no satisfà el requisit; límit de caràcters i quantitat es manté. API, autenticació, propietat i RLS existents conservades.

Compatibilitat: posts_body_length existent exigeix com a mínim1caràcter. postBodyForStorage representa el text absent amb un únic espai, com el patró de Repost, sense alterar SQL. La UI comprova trim() i no renderitza cos ni espaiat del bloc de text quan només hi ha imatges. Editor mostra camp buit, no espai artificial. Targeta compartida a Message conserva foto sense inventar el text Reposted a publication.

Fitxers: validators/post.ts; api/feed/posts/route.ts i [postId]/route.ts; feed/post-composer.tsx, feed-post-card.tsx, post-owner-controls.tsx; messages/shared-post-preview.ts.

## Proves

scripts/test-v21-photo-only-posts.cjs: rutes POST/PATCH, getFeedPage i preview reals sobre PostgreSQL temporal. Tres rols amb creació nomésfotos, persistència/ordre d'imatges, edició sense text, bloqueig retirada última foto, conversió a text, retorn a fotos i preview nomésimatge. També textnormal, completamentbuit/espais,1001caràcters,13fotos,URLinvàlida i visitant401. Migració0036 aplicada únicament dins de la base temporal per hidratar feed compatible amb Repost.

Navegador a3208: Photo, selecció de PNGlocaldeprova, Next, camp Post text buit i comptador0/1000, Post habilitat, publicació, recàrrega amb imatge i sense cos. Foto servida des de public/uploads del sandbox; cap connexió a Storage/Supabase real. Mòbil384CSS: sense desbordament, foto carregada i absència d'espaiat de text. Evidència v21-photo-without-text-local.png. Selecció del fitxer va trigar411,95s en la crida d'automatització; no és mesura del rendiment del servidor/publicació. Viewport restaurat.

Lint/build/TypeScript i diff check. No nova prova remota de Storage; adaptador de pujada del sandbox substitueix Storage per fitxer local, i la persistència usa base temporal. La publicació amb múltiplefoto es prova aSQL; al navegador s'ha publicat unafoto. No es certifiquen tots els fluxos de media per aquesta tasca.

## Validar

http://127.0.0.1:3208/ → Photo → seleccionar fotos → Next → deixar text buit → Post → recarregar. Aquí les publicacions són fictícies/aïllades, sense modificar Weldoo compartit. Sandbox temporal /private/tmp/weldoo-share-sandbox, mateix visor de la tasca anterior ampliat amb compositor i uploadlocal. Les dades en memòria desapareixen quan s'atura el procés.

Home integrada3206 també conté el canvi, però publicaria a la base compartida: fer les proves d'escriptura a3208. No deploy, SQL remot, commit/push ni nous missatges reals. SQL0036 de Repost segueix pendent al backend real. Producció conserva r3.
