# Home v21 — inventari comparatiu — 20/10/2026

Revisió de referència HTML/CSS/JS del prototip weldoo-v21.html, changelog DOCX v21 i codi actual. No és una nova certificació de tots els fluxos al navegador ni comparació píxel a píxel: el navegador no permet observar file://; s'ha llegit la referència local. Sense publicacions, correus, missatges, canvis SQL ni deploy durant aquesta auditoria.

El changelog «Changes since v19 ·29September2026» documenta sobretot perfil, pestanyes i menú. No enumera exhaustivament la Home. HTML és la font de detall de feed/compositor/compartició. Funcions de demostració són referència funcional, no instruccions per enviar dades reals.

## Inventari complet de l'abast Home

| Element | Implementació actual | Diferència o límit |
|---|---|---|
| Capçalera, logo i Home/Network/Events/Jobs/Academy | Present | Shell compartit; no revalidació exhaustiva dels altres apartats |
| Missatges i notificacions | Presents | No enviaments ni prova realtime nova en aquesta revisió |
| Menú My profile/My Activity/Settings/Log out | Present | Ordre coherent amb changelog; no antics My Jobs/My Events/My Courses |
| Navegació inferior i drawer mòbil | Presents | Breakpoint app768px, prototip760px; pendent unificar visualment |
| Tres columnes d'escriptori i laterals sticky | Present parcial | App max1128px,225/centre/280; laterals des1024px. Prototip amaga laterals a760px. Revisar especialment tauleta |
| Targeta pròpia, avatar, nom, rol, ubicació, Edit profile | Present | App usa dades reals; prototip conté literals demo. Segon metadada app és tipus de perfil vs empresa Weldoo al demo; decidir dada real desitjada |
| Portada de la targeta pròpia | Parcial | Prototip usa profileData.cover si existeix; Home actual sempre gradient, sense portada pròpia |
| Invite members | Maqueta visible | Input/botó desactivats i Coming soon. Prototip valida email i simula èxit; falta servei real, errors, límits i consentiment d'enviament |
| Entrada Share something + avatar | Present | Compositor modal |
| Post de text | Present | Comptador1000, validació, càrrega, cancel·lació, persistència; no confondre amb límit5000 de Repost/DB |
| Photo: selecció, arrossegar, miniatures, Next/Back | Present | Selecció màxima12 i validació pròpia; referència usa selecció/previsualització en dos passos |
| Photo: publicar només fotos | Falta | Prototip permet text buit si hi ha fotos. canSubmit i postSchema actuals exigeixen text |
| Carrusel de fotos, fletxes i indicadors | Present | No nova pujada durant auditoria; comportament implementat i provat prèviament |
| Video: selecció i preview | Parcial | Formats/10MB i dos passos presents; app marca Preview explícitament |
| Video: publicar i reproduir al feed | Falta | App tanca preview; no pujada, persistència ni renderer de vídeo al post. Prototip sí genera post amb vídeo local |
| Capçalera del post: avatar/nom/rol/data | Present | Enllaços reals i truncament; demo usa dades estàtiques |
| Text i …more/Show less | Present | Tres línies i expansió |
| Comptadors de likes/comentaris | Present | Actualització local; no llista de reactors exigida pel renderPost del prototip |
| Like | Present | Persistència i estat seleccionat |
| Comment i toggle dels comentaris | Present | Editor i comptador, gestió pròpia |
| Comentaris:4preview + mostrar tots | Present amb diferència | Prototip fa reverse i mostra nous primer; RPC/API actuals ordenen ascendent en presentació. Cal unificar ordre entre preview, nous i mostrar tots |
| Edit/Delete de comentari propi | Present | No escritures de prova durant auditoria |
| Accions de post | Diferent | Prototip renderPost:4 Like/Comment/Repost/Share. App local:5 amb Save al mig; labels Like/Comment/Repost ocultes sota900px. Cal decidir posició de Save i uniformar labels/mida mòbil |
| Save i My Activity Saved | Present com a extensió | No eliminar sense acord; toggleSave existeix al HTML, però no és la quarta acció del renderPost principal |
| Share → Copy link | Local validat per usuari | Enllaç estable /posts/UUID i fallback. No desplegat en producció r3 |
| Share → Send to contact | Falta | Selector amb cerca i multiselecció, preview a Message i enviament encara absents; necessitat de permisos i confirmació abans d'enviaments reals |
| Repost | Local implementat, pendent validació usuari | Modal, comentari opcional, original incrustat, persistència provada en PostgreSQL temporal. SQL0036 pendent al backend real; sandbox3207 per provar sense tocar Supabase |
| Event compartit al feed | Falta | HTML té sharedEvent i shareEvToFeed, amb banner, tipus, nom, dates/lloc/preu i enllaç al detall. App només comparteix/copía URL d'Events, sense aquesta targeta al feed |
| Menú propietari Edit/Delete de post i Report | Present com a extensió | No apareix a la capçalera del renderPost base, però és funcionalitat existent; conservar |
| Scroll infinit, spinner, final | Present | FeedList amb càrrega incremental, deduplicació i retry. Prototip gap4/8px, app gap20px; text final lleugerament diferent |
| Home mòbil edge-to-edge | Diferent | Prototip elimina marges horitzontals; app conserva main px4 i targetes arrodonides. ActivityLayout té tractament mòbil propi, Home no |
| Toasts i modals | Presents parcialment | Share/Repost locals nous; revisar coherència global com a tancament visual |

## Elements que no són omissions de la Home

rightSidebarHTML defineix People you may know i Upcoming events, però buildFeed NO l'invoca; apareix a My Activity. No afegir-los a Home per haver trobat funcions al fitxer. buildFeed mostra Invite members a la dreta. El menú del changelog elimina My Jobs/My Events/My Courses: no reintroduir-los. No hi ha filtre d'ordenació del feed al buildFeed que exigeixi una nova funcionalitat. Dades, noms i credencials de demo no són contingut a reproduir.

## Ordre proposat, una tasca i validació cada vegada

1. Validar Repost existent en sandbox; separar acceptació funcional local d'aplicar0036/deploy.
2. Share — Enviar publicación a un contacto (inclosa representació del post a Message).
3. Publicaciones de fotos sin texto.
4. Composición de Home y barra de acciones (desktop/tablet/mòbil,4accions,Save,labels,espaiats).
5. Portada y datos de la tarjeta de perfil en Home.
6. Orden y continuidad de los comentarios.
7. Compartir Events en el feed.
8. Publicación y reproducción de vídeo (Storage/backend, definir codecs/formats compatibles; demo no certifica avi/mov als navegadors).
9. Invitaciones por correo (necessita decisió de servei i abast; demo només simula).
10. Cierre integrado de Home:3rols,visitant,permisos,contingut retirat,paginació,teclat,responsive i estat local/producció.

## Fonts comprovables

Prototip: buildFeed3583–3648; renderPost3651–3770; Share3798ss; Repost3930ss; comentaris4115ss; sidebarHTML4273ss; shareEvToFeed12557ss; vídeo13806ss; sendInvite14105ss; submitPhotoPost14259ss; CSS mòbil2901ss.
App: src/app/page.tsx; components/feed/{post-composer,feed-post-card,feed-post-actions,feed-comments,feed-list,post-share,post-repost}.tsx; lib/constants/posts.ts; lib/validators/post.ts; lib/feed/queries.ts; db/migrations/0007_feed_recent_comment_preview.sql i0036_feed_reposts.sql. Informe basat en codi i evidències existents; qualsevol nova afirmació d'acceptació requereix validació de l'usuari.
