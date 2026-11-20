# Home — Portada y datos de la tarjeta de perfil — 20/10/2026

Implementat localment, pendent acceptació. Composició i barra d'accions validades per l'usuari. No desplegament, SQL ni canvis de dades compartides.

HomeProfileCard extreu presentació pròpia de Home: portada64px amb object-cover, avatar72px superposat22px i capa pròpia; degradat de referència si no hi ha portada o si falla la càrrega. Nom/ubicació llargs poden partir línia. Nom enllaça al perfil públic correcte; Edit profile conserva editor de rol i Complete profile/Sign in segons estat. Laterals continuen ocults a760px o menys.

getHomeProfileIdentity selecciona cover_url del professional per id de sessió; empreses/centres carreguen només entitat amb owner_profile_id de la sessió i usen nom,logo,cover,ubicació i URL de l'entitat. Si falta entitat o falla lectura, conserva identitat disponible de sessió i degradat. Sense service role. Consulta específica Home, iniciada en paral·lel amb el feed, no amplia getAppShellAuth global ni afegeix consultes a altres pàgines.

No s'inventa empresa ocupadora: el model professional actual no desa aquesta dada i el Weldoo del HTML és literal de demo. Segona metadada manté Professional/Company/Training provider. Headline real del compte es conserva, amb tipus de perfil com fallback; ubicació real o Location not set.

scripts/test-v21-home-profile-card.cjs sobre PostgreSQL temporal: professional/empresa/centre, portada pròpia, identitat d'organització, logos/ubicacions, URLs públiques de rol, filtre de propietari, falta d'entitat/portada i error de lectura. PASS. Lint/build/TypeScript i diff check correctes.

Navegador3206: Home integrada amb sessió Demo User, portada absent→gradient i avatar superposat, dades reals i editorprofessional. Visor aïllat3208/profile-card usa el mateix component i helper amb tres identitats fictícies; portades de mostra només sobreescrites en aquest visor, no aDB. Tres imatges carregades naturalWidth800 i alçada64px; portada invàlida desapareix i mostra degradat. Enllaços d'edició professional/empresa/centre comprovats per href, sense navegar ni modificar perfil. Evidència v21-home-profile-card-cases.png. No pujada de noves portades ni escriptures en Supabase.

Validar Home: http://127.0.0.1:3206/ . Casos visuals aïllats, en escriptori: http://127.0.0.1:3208/profile-card . Els perfils/editors del visor no són una còpia completa de l'app; la seva navegació no s'ha habilitat allà. Validar enllaços integrats a3206. No nous SQL;0036Repost continua pendent al backend real. Producció conserva r3. No començar ordre de comentaris fins validació.
