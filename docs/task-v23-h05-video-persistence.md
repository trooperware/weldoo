# V23 H05 — Vídeo persistent del feed

Implementat i validat localment el 30/10/2026. No desplegat ni activat a PRO.

El compositor conserva la seqüència V23: Add video, selecció d’un fitxer fins a 10 MB, Next després de carregar un fotograma, text opcional fins a 1000 caràcters i Post. No s’afegeixen botons. Els fitxers que el navegador no pot reproduir continuen bloquejats; no es transcodifiquen AVI/OGV/MPEG.

El navegador puja directament al bucket privat post-videos: evita passar 10 MB pel límit de petició del servidor de l’aplicació. L’API comprova sessió activa, onboarding, ruta pròpia, mida, MIME i signatura del contenidor; la migració també valida propietat, objecte existent i exclusió foto/vídeo. Un UUID compartit amb el fitxer identifica la publicació i fa els reintents idempotents. Un error conserva text i vídeo. Cancel·lar o desmuntar el compositor intenta retirar pujades sense referència; RLS impedeix retirar fitxers que ja pertanyen a una publicació.

video_path es llegeix al feed, detall, Activity, reposts i referències de Messages. La reproducció utilitza controls natius, playsInline, sense autoplay. El vídeo queda fora dels enllaços del repost per no niar controls interactius. Editar el text conserva el vídeo; eliminar la publicació intenta netejar el fitxer. Les fallades de neteja queden al registre del servidor; una desconnexió pot deixar una pujada sense ús que cal incloure a les revisions de Storage.

El bucket és privat i els objectes són immutables. Només el propietari o qui pot llegir la publicació publicada accedeix al vídeo. La ruta emet un enllaç signat d’una hora amb Cache-Control private/no-store, compatible amb les peticions Range del reproductor. Un enllaç ja emès pot continuar funcionant fins que caduqui; no és revocació instantània.

## Validació executada

- PostgreSQL temporal amb migracions reals i RLS: publicació pels tres rols, text opcional, recàrrega/hidratació, reintent únic, propietat, perfils inactius, barreja foto/vídeo, mida i signatura, fitxer privat sense publicar, retirada a draft, edició, eliminació i compatibilitat amb flag desactivada. Repost i referència compartida conserven el vídeo.
- Navegador amb components i handler POST reals sobre aquesta base temporal. El transport d’autenticació/Storage és un adaptador local, no una instància Supabase desplegada. MP4 publicat després d’un error controlat, esborrany conservat, recàrrega amb post persistent, dos vídeos readyState4 i reproducció amb currentTime avançant. Desktop1280 i mòbil390 sense desbordament.
- 26 proves de regressió de publicacions/Activity, TypeScript, ESLint i compilació.
- Scripts: scripts/test-v23-feed-video.cjs i scripts/render-feed-video-review.mjs. Per PostgreSQL, PGLITE_PACKAGE_PATH ha d’apuntar a una instal·lació temporal de @electric-sql/pglite. FEED_VIDEO_REVIEW_SERVER=true inicia el servidor de revisió local a127.0.0.1:5560.
- Evidències: output/planning/feed-video-review, des de l’arrel del projecte. El fixture de revisió no forma part de les rutes del producte.

## Activació al destí cloud pendent, sense executar

1. Preparar còpia actualitzada i comprovar esquema fins a0070 en el destí aprovat.
2. Aplicar src/db/migrations/0071_feed_video_v23.sql.
3. Executar src/db/checks/0071_feed_video_preflight.sql: les cinc comprovacions han de donar true.
4. Publicar un candidat de revisió amb WELDOO_FEED_VIDEO_V23_ENABLED=true. Per defecte és false; amb el flag desactivat les consultes no demanen la columna nova i es manté el preview existent.
5. Validar upload/info/download/enllaç signat/Range amb Storage real i els tres comptes, incloent errors i permisos. No considerar aquesta integració remota validada per les proves locals.
6. Només després de revisió, activar a PRO. Es pot tornar a desactivar el flag sense revertir destructivament la migració; els fitxers i dades es conserven.

LinkedIn, certificats i noves inscripcions es mantenen bloquejats. La implementació no canvia aquests controls.


## T54 — Integració amb Storage real en proves

CandidatR8 congelat des deR7:620fitxers verificats,19canvis de runtime, compilació correcta. Paquet i manifest a output/planning/feed-video-real-storage. Supabase local nou weldoo-feed-video-0071 (API55421,DB55422), amb71migracions i preflight0071:5/5true. Auth,PostgreSQL,PostgREST i Storage reals, sense adaptador. Només comptes nous de prova; cap dada de PRO copiada. L’ACL inicial local reprodueix els grants històrics de les taules; RLS es manté.

34comprovacions correctes: pujada4.372.373bytes pels tres rols,metadata,objecteprivat,publicació,textopcional,reintentúnic,propietat,URLsignada,Range206,integritat,immutabilitat,proteccióreferències,edició,draft,eliminació,límit10MB i contenidorfals.30checks inicials i4finals renovant la sessió local invalidada pel logout global del navegador. Professional publica des de la UI,recarrega,reprodueix i veu el repost; Company/School inicien sessió i descodifiquen els vídeos persistents. Mòbil390 sense desbordament.

No es desplega a PRO. Queda pendent revisió/autorització i validació de la configuració cloud del destí. Les proves reals locals no certifiquen aquesta configuració cloud ni tots els còdecs/dispositius. Bloquejos i límit d’una hora dels enllaços signats es mantenen.
