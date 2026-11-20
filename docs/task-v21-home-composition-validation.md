# Home — Composición y barra de acciones — 20/10/2026

Implementat local, pendent validació. Fotos sense text validat per l'usuari. Sense deploy, SQL ni canvis de contingut compartit.

Home: màxim1128px, tres columnes amb laterals225/280 i gap24 en escriptori. Des761px es mostren laterals, reduint-se si cal fins140/180 i reservant240al feed; evita copiar el desbordament de les columnes fixes en tauleta estreta. Fins760 una columna sense marges horitzontals, laterals ocults. Header/drawer globals conserven breakpoint768; no es modifica shell d'altres pantalles en aquesta tasca. Separació compositor/feed12px (4+8 del prototip); posts8px en FeedList.

Barra autenticada: Like · Comment · Repost · Share. Save passa al menú de tres punts per conservar funcionalitat. Etiquetes visibles a totes les amplades; fins1000 icona sobre text11px per cabre al feed estret de tauleta; desktop13px inline. Si l'original d'un repost ja no està disponible, Repost no s'ofereix i queden tres accions. Visitant conserva Share/copiar enllaç. Like conserva optimistic update i rollback. Menú Save usa API/RLS existents, estat pendent, error i refresh. Guardats segueixen disponibles a My Activity.

Verificació integrada de Home3206: amplades CSS320,384,600,760,761,900,1128,1280; scrollWidth=innerWidth en totes. Columnes a761:200,5/240/240,5; a900:225/315/280; a1280:225/575/280. Diferència entre ample màxim1128 i disponible a1128 és padding lateral32. Cap nova prova d'escriptura en aquest backend compartit.

Sandbox3208 amb components reals copiats i API Save existent: guardar post fictici des de menú, recarregar i comprovar Remove from saved; retirar i comprovar Save post. No dades compartides modificades. Aquest visor només mostra el feed aïllat; la composició de tres columnes es valida a Home3206. Evidències v21-home-composition-mobile.png i v21-home-composition-desktop.png. Viewport restaurat. Lint/build/TypeScript correctes; diff check. No noves proves SQL perquè aquesta tasca no canvia consultes ni permisos.

Validar composició: http://127.0.0.1:3206/ . Proves d'escriptura amb dades fictícies: http://127.0.0.1:3208/ . Producció no canvia. No iniciar la següent tasca de portada/dades fins acceptació.
