# Activació i validació de les funcionalitats v23 a producció

> **Desembre de 2026:** les variables `WELDOO_*_ENABLED` d’aquesta guia ja no cal configurar-les a Vercel. Totes les funcions estan activades per defecte a `src/lib/features.ts`; per apagar-ne una en una emergència, posa’n el nom a `WELDOO_DISABLED_FEATURES` i torna a desplegar.

24 d’octubre de 2026. El codi ja és a https://weldoo.vercel.app, amb accés privat. Per activar les novetats implementades cal verificar i aplicar les migracions pendents 0036–0046, i després publicar el mateix candidat amb les activacions corresponents. Aquesta guia es conserva com a procediment. **Actualització: executat a producció el 24/10/2026**, inclosa la correctiva 0047 de permisos. Les onze activacions estan a `true` en un desplegament nou. No tornis a aplicar aquests fitxers: consulta el [registre d’execució](v23-production-activation-2026-10-24.json). Les observacions prèvies que segueixen són històriques.

## Punt de partida

El desplegament actual és `dpl_EsovqYJ1NuiR3AMGVkP5psiw5n9H`. El paquet congelat té SHA256 `7cb7c6b7046c8cf2d994e22843b76ae3d18374230c5da10daef7f2fd24119e28`; la configuració efectiva es conserva a [registre del desplegament](v23-production-deployment-2026-10-24.json).

La lectura de metadades del 24/10 a les 11:21 Europe/Madrid no exposa els objectes nous de 0036–0043 ni 0046. Les versions de les funcions d’agenda i les polítiques de fotos de 0044/0045 necessiten comprovació SQL. Els camps i funcions principals v21 sí que hi apareixen. Aquest inventari no certifica l’historial, les polítiques ni l’aplicació completa d’una migració.

Preview i Production utilitzen la mateixa configuració de Supabase. Les proves de guardat fetes a qualsevol dels dos entorns afectaran aquella base.

## Abans del primer canvi

1. A Supabase, selecciona el projecte vinculat a Weldoo i comprova que és el que configura `NEXT_PUBLIC_SUPABASE_URL` a Production. Mantén les credencials fora de captures i missatges.
2. Confirma una còpia de seguretat recuperable de la base i conserva els fitxers de Storage que vulguis protegir; una còpia SQL no inclou els binaris de Storage.
3. Obre SQL Editor i executa [v23-activation-inventory.sql](../src/db/checks/v23-activation-inventory.sql). És només lectura. Abans d’aplicar les migracions és normal veure `false` als objectes nous. Les dependències existents han de donar `true`, RLS ha de continuar activat i els dos recomptes d’organitzacions duplicades han de ser zero. Comprova també que existeixen els buckets històrics `avatars` i `covers` amb les polítiques pròpies del projecte.
4. Contrasta els resultats amb l’historial i les definicions del projecte. Si un objecte nou ja existeix, no tornis a executar aquell fitxer automàticament: resol primer si està complet o parcial. Aquests SQL no són idempotents. La 0038 afegeix posicions a `profiles`, `companies` i `training_providers`, no a `professional_profiles`.
5. Mantén apagades les activacions v23 fins que s’hagi verificat el bloc corresponent. Les dependències específiques són 0018 per als estats Company/School, 0023 per a gestió/permisos d’Events, 0026 per a agenda/ponents i Storage per a les fotos. No tornis a aplicar 0001–0035 ni executis un reset.

## Migracions i activacions exactes

Executa cada fitxer pendent complet, de `begin` a `commit`, en aquest ordre. Registra resultat, hora i empremta del fitxer. Les empremtes originals són al [manifest](v23-activation-manifest.json). Si hi ha un error, atura el bloc i conserva el missatge; no eliminis objectes ni afegeixis `IF NOT EXISTS` per amagar-lo.

| Bloc | Migració | Funció que habilita | Variable a `true` després de verificar |
| --- | --- | --- | --- |
| A | [0036_feed_reposts.sql](../src/db/migrations/0036_feed_reposts.sql) | Repost amb referència a la publicació original | `WELDOO_FEED_REPOSTS_V23_ENABLED` |
| A | [0037_profile_photo_v23.sql](../src/db/migrations/0037_profile_photo_v23.sql) | Guardar foto; sincronitzar logo d’organització | `WELDOO_PROFILE_PHOTO_V23_ENABLED` |
| A | [0038_profile_cover_v23.sql](../src/db/migrations/0038_profile_cover_v23.sql) | Portada, posició i retirada | `WELDOO_PROFILE_COVER_V23_ENABLED` |
| A | [0039_profile_status_v23.sql](../src/db/migrations/0039_profile_status_v23.sql) | Estat del perfil segons el rol | `WELDOO_PROFILE_STATUS_V23_ENABLED` |
| A | [0040_profile_experience_v23.sql](../src/db/migrations/0040_profile_experience_v23.sql) | Experiència professional | `WELDOO_PROFILE_EXPERIENCE_V23_ENABLED` |
| A | [0041_profile_education_v23.sql](../src/db/migrations/0041_profile_education_v23.sql) | Formació i certificacions declarades | `WELDOO_PROFILE_EDUCATION_V23_ENABLED` |
| A | [0042_activity_reaction_types_v23.sql](../src/db/migrations/0042_activity_reaction_types_v23.sql) | Lectura dels quatre símbols de reacció a Activity | `WELDOO_ACTIVITY_REACTIONS_V23_ENABLED` |
| B | [0043_event_feed_sharing_v23.sql](../src/db/migrations/0043_event_feed_sharing_v23.sql) | Compartir un Event al feed | `WELDOO_EVENT_FEED_SHARING_V23_ENABLED` |
| C | [0044_event_agenda_details_v23.sql](../src/db/migrations/0044_event_agenda_details_v23.sql) | Hores d’inici/final i descripció de l’agenda | `WELDOO_EVENT_AGENDA_V23_ENABLED` |
| C | [0045_event_speaker_photos_v23.sql](../src/db/migrations/0045_event_speaker_photos_v23.sql) | Fotos privades de ponents | `WELDOO_EVENT_SPEAKER_PHOTOS_V23_ENABLED` |
| C | [0046_event_visibility_v23.sql](../src/db/migrations/0046_event_visibility_v23.sql) | Ocultar/mostrar conservant l’estat anterior | `WELDOO_EVENT_VISIBILITY_V23_ENABLED` |

**Correctiva aplicada: [0047_event_visibility_execute_permissions.sql](../src/db/migrations/0047_event_visibility_execute_permissions.sql).** Retira també el permís directe d’`anon` sobre `set_event_visibility`, concedit pels permisos predeterminats de Supabase. S’aplica després de 0046 i no requereix cap variable addicional. La prova de regressió reprodueix aquest cas.

La 0039 inicialitza l’estat professional a partir de l’availability anterior; no crea estats aleatoris. La 0042 assigna 👍 als Likes històrics i no afegeix un selector de reaccions. La 0045 crea el bucket privat `event-speaker-photos`, límit de 3 MB i emmagatzematge WebP; l’aplicació converteix els JPG/PNG/WebP acceptats.

**Ordre obligatori: 0026 → 0044 → 0045.** La 0045 amplia la mateixa funció que la 0044; executar 0044 després retiraria la validació de `photoPath`. Agenda i fotos requereixen també `WELDOO_EVENT_PROGRAM_V21_ENABLED=true`, ja actiu al desplegament actual.

## Comprovar cada bloc abans d’activar

Després d’A, repeteix l’inventari i comprova les files 0036–0042: columnes presents, funcions amb `security_invoker=true`, execució per a `authenticated` i bloqueig d’`anon`. Les files de blocs encara no aplicats poden continuar a `false`.

Després de B, executa [comprovació 0043](../src/db/checks/0043_event_feed_sharing_preflight.sql). Després de C, executa les comprovacions [0044](../src/db/checks/0044_event_agenda_details_preflight.sql), [0045](../src/db/checks/0045_event_speaker_photos_preflight.sql) i [0046](../src/db/checks/0046_event_visibility_preflight.sql), i repeteix l’inventari. Tots els `passed` dels blocs aplicats han de ser `true`. Si hi ha objectes parcials o errors, atura l’activació i revisa’ls; no continuïs només perquè el fitxer anterior mostrava success.

Aquestes comprovacions inspeccionen estructura i permisos bàsics. Les proves funcionals de propietari/aliè/visitant continuen sent necessàries. La seqüència completa de les 11 migracions i els inventaris abans/després s’ha executat correctament en PostgreSQL temporal amb `scripts/test-v23-activation-inventory-sql.cjs`; no s’ha executat a producció.

## Publicar amb les activacions

1. A Vercel, projecte `weldoo`, configura a l’àmbit **Production** només les variables dels blocs que hagin passat les comprovacions. Les del següent bloc es mantenen a `false`. Conserva les deu activacions v21 que ja estan a `true`, la contrasenya privada i `NEXT_PUBLIC_APP_URL=https://weldoo.vercel.app`.
2. Publica un desplegament nou del mateix candidat. El desplegament actual es va crear amb valors explícits de build i runtime: no reutilitzis l’ordre anterior amb els `false`, ni donis per fet que canviar la configuració general o prémer Redeploy substitueix aquests valors. Revisa els valors efectius del nou desplegament abans de promocionar-lo. Els canvis de variables s’apliquen als desplegaments nous. [Documentació de Vercel](https://vercel.com/docs/environment-variables).
3. Comprova READY, accés privat i càrrega de Home/Events; després assigna el nou desplegament a `weldoo.vercel.app` i valida el bloc. És preferible validar A, després B i després C per identificar el primer punt de fallada.
4. Mantén una correspondència entre les migracions executades i l’historial del projecte. La carpeta actual `src/db/migrations` usa numeració pròpia; no executis `supabase db push` ni reparis l’historial a cegues com si fos una carpeta estàndard de migracions amb timestamp. [Documentació de Supabase](https://supabase.com/docs/guides/deployment/database-migrations).

## Validació a producció

Utilitza comptes i contingut de prova identificables, per exemple `VALIDACIÓ V23`, sense dades personals reals. Comprova sempre guardar, recarregar i consultar des d’un altre compte. Fes proves amb Professional, Company i School actius i amb onboarding complet; els casos privats també s’han de consultar com a visitant.

| Bloc | Prova | Resultat esperat |
| --- | --- | --- |
| A | Canviar foto i portada amb els tres rols; moure la portada i recarregar | Persistència i identitat coherents entre perfil/Home/Network. Cancel·lar no canvia dades; editar un perfil aliè no és possible. |
| A | Canviar estat i tornar a carregar | Professional: None/Open to work/Hiring. Company/School: None/Hiring. |
| A | Afegir, editar i retirar una entrada de prova d’experiència i formació | Persistència del professional, sense canviar About ni altres dades. |
| A | Fer Repost d’una publicació de prova, amb text i sense | Apareix al feed i Activity; enllaça l’original. Un original retirat no reapareix com a còpia pública. No fer proves sobre publicacions alienes reals. |
| A | Consultar Likes antics i Activity | Els Likes històrics apareixen com 👍. No esperar un selector nou ni inventar reaccions per generar els altres símbols. |
| B | Compartir un Event publicat al feed i recarregar | Targeta correcta a Home/Activity i enllaç al mateix Event. Un borrador privat no es pot compartir. |
| C | School: crear Event de prova amb agenda, ponents i foto; editar i recarregar | Es conserven hores, descripció, ordre i fotos. Fitxer invàlid retorna error recuperable; canviar de foto no deixa el formulari bloquejat. |
| C | School: ocultar un Event publicat i consultar-lo com a visitant; després mostrar | Desapareix de les lectures públiques mentre està ocult i recupera l’estat original en mostrar-lo. Un borrador ocult continua sent borrador en mostrar-lo. |
| C | Un altre compte intenta gestionar l’Event de prova | No pot editar, ocultar ni eliminar l’Event d’un altre propietari. |

La comprovació del selector natiu de fotos és part d’aquestes proves: encara no tenia validació visual positiva en el navegador de destí. Neteja només contingut creat expressament per a la prova mitjançant les accions normals, o deixa’l arxivat/ocult i identificat; no esborris contingut real.

## Si una activació falla

Desactiva la variable afectada en un desplegament nou i conserva les dades. El desplegament actual del 24/10 amb v23 desactivat és el punt de retorn inicial; no tornis directament a una versió molt anterior sense revisar-ne la compatibilitat.

Desactivar una variable o recuperar un frontend no desfà SQL ni dades: un Event ocult continuarà ocult. Si cal recuperar-lo, resol l’operació de visibilitat amb la versió compatible abans de desactivar-la. No eliminis columnes, relacions, funcions ni buckets com a rollback automàtic.

## Funcions que aquestes migracions no completen

Continuen pendents inscripcions, Attending i recomptes; creació d’Events per Company; sala Weldoo; idioma Other i equivalència del borrador mínim; vídeo persistent al feed; invitacions per correu; editors/camps de perfil pendents; missatgeria prèvia a acceptar una invitació; i les adaptacions v23 següents.

Les activacions v21 `WELDOO_PROFILE_SKILLS_V21_ENABLED`, `WELDOO_ORGANISATION_PROFILE_V21_ENABLED` i `WELDOO_NETWORK_MUTUALS_V21_ENABLED` també continuen apagades. Requereixen verificar 0017, 0018 i 0019/0021 respectivament, amb els seus controls i acceptació; no són tres migracions noves que s’hagin de repetir. No s’inclouen automàticament en aquest lot.
