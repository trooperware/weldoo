# V23 C01–C05 — Applicants

Validació local del 24/10/2026. Implementació completada en desenvolupament; no desplegada ni activada a producció.

- Modal Applicants exclusiu de l'organització propietària, amb Applied, Reviewed, Selected, Discarded, recomptes reals, buits i paginació de 20.
- Canvi d'etapa persistent; control de concurrència i permisos en PostgreSQL. No modifica l'estat original de la candidatura del professional.
- Notes privades amb Save, Cancel, edició i esborrat; màxim 5.000 caràcters. Notes conservades en canviar d'etapa, invisibles al candidat i altres organitzacions.
- View profile mostra la pantalla pública real superposada. Tancar-la conserva candidatura, etapa i nota. About/Activity conserven el mode de vista integrada.
- Files i controls adaptats a 320/390 px; desplaçament de pestanyes, notes llargues i modal sense desbordament.

## Evidència

SQL real a PGlite: 25 candidats, paginació estable 20+4 a Applied, quatre recomptes, mapatge de dades antigues, permisos negatius, conflicte d'escriptura i notes. Suite de regressió de pestanyes de perfil amb tots els rols correcta.

Navegador amb Supabase local real: School i candidatura Professional creades per a proves. Applied → Reviewed → Selected → Discarded; note Save/Cancel; perfil obert repetidament, About/Activity i retorn sense perdre l'estat. Compilació estable a localhost:3219, sense la recàrrega intermitent del servidor de desenvolupament. Prova mòbil del perfil correcta.

Build Next complet (68 pàgines estàtiques), TypeScript i ESLint correctes. Captures a `.tmp/v23-jobs-review/c02-reviewed.png`, `c03-profile.png`, `c04-mobile.png`, `c05-profile-mobile.png` dins del workspace.

## Activació posterior

Requereix les migracions de Jobs 0049–0053, més 0054 i 0055, i `WELDOO_JOB_APPLICANTS_V23_ENABLED=true`. Només aplicades a la base local de proves. Validació remota pendent d'un desplegament autoritzat.
