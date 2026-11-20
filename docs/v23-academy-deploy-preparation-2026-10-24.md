# Candidat V23 fins a Academy — 24/10/2026

Estat: preparat i validat en local; **no desplegat**. Marketplace no s'ha començat. L'abast inclou els canvis de Jobs, Candidates i Academy acumulats des de l'última producció.

## Candidat comprovat

- 1.018 fitxers congelats, sense fitxers d'entorn, credencials locals, còpies de dades, node_modules ni configuració privada de Vercel.
- Manifest SHA-256: `c4f08019d3561852e7ceef5c06ffeb91228f9240a4f4fcd77129f5c81684b181`.
- Paquet: `.tmp/releases/2026-10-24-v23-academy/weldoo-v23-academy-source.tar.gz` a l'arrel del workspace. Manifest amb hash de cada fitxer i paquet SQL al mateix directori.
- Instal·lació neta amb el lockfile: 380 paquets auditats, 0 vulnerabilitats detectades. Compilació optimitzada correcta (75 pàgines estàtiques). Els fitxers congelats no han canviat durant la compilació.
- Execució del candidat compilat al port local 3219; My Courses i Enrolled comprovats amb sessió School de proves.
- SQL/RLS, progrés, quiz, sanejament de contingut, mitjans privats, tres rols, creació/edició i visibilitat comprovats. Detall als documents `v23-academy-authoring-validation.md` i `v23-my-courses-validation.md`.

## Producció consultada, sense modificacions

Vercel `weldoo`, desplegament actual `dpl_FGbjirhG7rQa2tLZr2aPaEocy3KU`, estat READY. La variable d'accés privat continua configurada. L'inventari no ha llegit ni exposat el seu valor.

L'inventari SQL de només lectura confirma que encara falten les noves estructures d'Academy i Candidates i els buckets de documents d'ofertes i imatges de lliçons. L'última migració remota registrada és 0048. S'han preparat **17 migracions pendents, 0049–0065**, amb hashes i ordre:

| Migracions | Contingut |
| --- | --- |
| 0049–0051 | Documents d'ofertes, camps V23 i propietat School |
| 0052–0053 | Visibilitat d'ofertes i anunci al feed |
| 0054–0055 | Etapes i notes privades d'Applicants |
| 0056–0059 | Catàleg Academy, inscripcions, totals de registre i programa |
| 0060–0061 | Capítols/lliçons i progrés privat amb validació de quiz |
| 0062–0063 | Portades, ponents i imatges privades de lliçons |
| 0064–0065 | Autoría Company/School, esborranys transaccionals i visibilitat |

S'ha verificat el hash de la còpia existent i restaurat de nou en una base local buida. La seqüència 0036–0065 completa passa sobre aquella còpia: es conserven 22 perfils, 17 ofertes i 15 cursos; les taules noves tenen RLS actiu. L'assaig no modifica producció.

## Passos del desplegament

1. Fer una **còpia actualitzada** de la base i dels fitxers Storage, i verificar-ne restauració i hashes. La còpia comprovada és de les 09:42 UTC d'avui; no s'ha de considerar una còpia immediata al desplegament.
2. Repetir l'inventari de només lectura per descartar canvis al destí i confirmar que cada migració continua pendent. No executar el paquet a cegues sobre una base parcialment migrada.
3. Aplicar 0049–0065 en ordre, mantenint les funcionalitats noves desactivades fins que acabin les comprovacions. Registrar el resultat de cada fitxer; aturar-se si algun falla. 0050 afegeix primer un valor enum fora de la transacció, tal com indica el fitxer.
4. Comprovar taules, funcions, restriccions i polítiques; permisos Company/School; privacitat d'esborranys, documents, notes, progrés i imatges. No executar les proves amb dades sintètiques contra producció.
5. Publicar el candidat protegit amb aquestes sis activacions en build i runtime, preservant les activacions existents i la contrasenya privada:
   - `WELDOO_JOB_FORM_V23_ENABLED=true`
   - `WELDOO_JOB_ATTACHMENTS_V23_ENABLED=true`
   - `WELDOO_JOB_VISIBILITY_V23_ENABLED=true`
   - `WELDOO_JOB_FEED_V23_ENABLED=true`
   - `WELDOO_JOB_APPLICANTS_V23_ENABLED=true`
   - `WELDOO_ACADEMY_CATALOG_V23_ENABLED=true`
6. Si es fa Preview, recordar que **Preview i Production comparteixen Supabase**: qualsevol escriptura a Preview afecta la base real. Primer verificar accés privat i lectures. Les proves de publicació/edició necessiten dades identificades de validació.
7. Revisar amb Professional, Company i School: crear esborrany, editar, publicar, obrir el curs, completar una lliçó/quiz, tornar a Enrolled, ocultar/mostrar, guardar/retirar i gestionar candidats. L'eliminació només amb contingut descartable explícitament identificat.
8. Promoure a producció després de revisar el candidat. Verificar `weldoo.vercel.app`, l'accés privat i les rutes Jobs, Academy, My Courses i Applicants.

## Pendents que es mantenen visibles

- **A08/A09:** configurar i validar el proveïdor i la sala real de webinar, disponibilitat, permisos i compatibilitat d'incrustació. La prova local no acredita funcionament del proveïdor en producció.
- **A14:** definir emisor i regles del certificat. El progrés i la finalització funcionen; Download certificate continua desactivat.
- Els cursos antics no obtenen contingut, inscripcions ni valoracions inventats. Els cursos online sense capítols necessiten que el propietari els completi des del constructor.
- Subsisteixen els pendents anteriors de la resta de V23; aquest candidat no representa tota la versió 23 acabada.

## Recuperació

Conservar el desplegament anterior i la còpia nova. Si falla la interfície, tornar al desplegament anterior i desactivar les sis activacions noves, mantenint les dades i taules afegides. No esborrar columnes ni restaurar sobre producció ocupada automàticament: una restauració completa podria perdre dades creades després de la còpia. Els objectes Storage sense referències continuen privats; no hi ha una neteja destructiva automàtica.

Fitxers operatius i evidències (fora del repositori): `manifest.json`, `migration-manifest.json`, `production-inventory.json`, `vercel-inventory.json`, `rehearsal.json`, `build.log` i `candidate-my-courses.png`, dins `.tmp/releases/2026-10-24-v23-academy/`. La còpia de dades i els logs de restauració són privats i no formen part del paquet desplegable.


## Execució a producció — 24/10/2026

Autoritzada explícitament pel titular. Còpia actualitzada a `.tmp/backups/2026-10-24-v23-academy/`: restauració verificada en base local aïllada, 54 taules, 464 registres, 37 fitxers Storage (22.739.638 bytes), hashes comprovats. És una còpia local privada; no inclou configuració dels serveis ni contrasenyes de rols.

Aplicades les 17 migracions 0049–0065 del manifest congelat, totes amb resultat correcte. Els recomptes de les taules públiques existents coincideixen amb la còpia; RLS actiu a les 8 taules noves i buckets d'adjunts i imatges privats. No s'han inserit dades de prova a producció.

Candidat `dpl_E3MLmG7xLSKNzpzX9MPFgssUaZKS`, estat READY, promogut a https://weldoo.vercel.app. Assignació del domini verificada per l'API. Les sis activacions noves estan actives, preservant les 21 anteriors i SITE_PASSWORD. Empremta del manifest de fonts: `c4f08019d3561852e7ceef5c06ffeb91228f9240a4f4fcd77129f5c81684b181`.

Comprovacions: URL temporal amb autenticació Vercel i accés privat correcte; al domini final, rebuig de contrasenya incorrecta, acceptació de l'existent, cookie Secure/HttpOnly, rutes Home, autenticació, Network, Events, detall d'event, Jobs i Academy sense errors; Activity i Settings redirigeixen a autenticació, API d'edició retorna 401 sense sessió i endpoint dev retorna 404. Revisió visual del catàleg i d'un curs antic sense capítols, que mostra l'estat buit previst.

La validació funcional amb comptes Professional, Company i School queda preparada per al titular. Les comprovacions de producció fetes aquí són de lectura i accés; les proves completes d'edició, publicació i progrés dels tres rols s'havien executat localment. Es mantenen els pendents A08/A09 (proveïdor de webinar real) i A14 (certificats).

Evidències: `.tmp/academy-production-20261024/` (applied.json, activation-check-passed.json, candidate-smoke.json, production-smoke.json, alias.json i production-academy.png). Candidat anterior disponible: `dpl_FGbjirhG7rQa2tLZr2aPaEocy3KU`. Per revertir interfície, promoure'l; conservar les migracions i les dades, sense restauració destructiva automàtica.
