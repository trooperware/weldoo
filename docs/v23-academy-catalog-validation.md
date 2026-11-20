# V23 A01–A04 — Academy catalogue

Implementació i validació local, 24/10/2026. No desplegada a producció.

- Targetes completes navegables amb tipus, nivell, durada, data/lloc o recompte real d'inscrits. Valoració només si existeix una dada importada/verificada; no s'inventa quan falta.
- Cerca per títol, Type (Online training, Webinar, In person), dates, nivell, rol i idioma. Els tallers antics s'inclouen a In person. Cerca i dates s'apliquen directament. Menús amb Clear; sense botons Search/Apply afegits.
- Estat de filtres a URL, retorn del detall i Enrere. Dates inclusives i validació de rangs.
- Mòbil fins a 760 px: files amb miniatura 96×96, nivell, metadades i valoració; sense descripció ni View course redundant. Tota la targeta obre el curs.
- Càrrega automàtica en desplaçar-se, 12 cursos per petició. Peticions antigues avortades, deduplicació i errors recuperables amb desplaçament. Sense controls Previous/Next nous a V23.

## Comprovacions

Navegador contra Supabase local real: tres tipus, cerca TIG, idioma French, interval 21–22 novembre, Enrere, accés tocant la miniatura i retorn. 320 i 390 px sense desbordament. Llista de 16 cursos: 12 inicials + 4 en desplaçar-se, 16 identificadors únics.

SQL: metadades exclusivament de cursos publicats, drafts/events exclosos, identitat dels inscrits privada, valoracions no editables per usuaris; combinacions de filtres i tallers antics. Regressió V21 amb 125 cursos, paginació estable, comodins literals, dates i rols correcta. TypeScript, ESLint i build complet de 69 pàgines correctes.

## Dependències explícites

La càrrega de portades correspon a A18; el lector de portada està preparat. A10–A14 habilitaran inscripció/progrés sobre `course_enrollments`. A17 habilitarà creació Company a més de School. No s'han creat controls de valoració, compra o pagament.

Activació posterior: SQL 0056 i 0057, `WELDOO_ACADEMY_CATALOG_V23_ENABLED=true`, juntament amb discovery V21. Actualment només a local. Fitxers de prova i captures a `.tmp/v23-academy-review/`.
