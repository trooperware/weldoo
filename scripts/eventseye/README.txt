EventsEye local trial (2026-12-01)

Run from the Weldoo workspace root:
python3 app/scripts/eventseye/import_local.py --html .tmp/eventseye-import-20261201/raw/page1.html .tmp/eventseye-import-20261201/raw/page2.html --out output/planning/eventseye-import-20261201 --today 2026-12-01
python3 app/scripts/eventseye/test_import_local.py

Inputs are saved public HTML from:
https://www.eventseye.com/fairs/st1_trade-shows_welding.html
https://www.eventseye.com/fairs/st1_trade-shows_welding_1.html
Read as ISO-8859-1, matching the source. No remote scripts are executed.
No dependencies beyond Python standard library. No environment/secrets read.

Output: local SQLite review queue, JSON factual export, conflict report and HTML report.
This is NOT a Weldoo course_events insertion, nor a production-ready publication payload.
The local app uses production Supabase, so it is deliberately not used for this trial.
No production database was queried or changed. Existing Weldoo duplicate comparison is pending before any future publication.

Identity: EventsEye numeric event ID + edition year. Exact repeats are no-ops; source changes update only source_json. manual_json is never overwritten. Separate years remain separate editions. Different source IDs with matching normalized title/city/year are held in conflicts.json, not inserted. Two different occurrences of the same event/year fail closed for review; do not silently merge. Disappearing source rows are not deleted automatically.

Dates: retain source precision, inclusive date-only end derived from stated duration; do not invent timezone/hour or language. Unconfirmed dates remain null. Past events are stored for traceability with excluded_past status. Missing country/city/date information requires review. No descriptions, images or organiser identities are copied or fabricated.

Access review:
- https://www.eventseye.com/robots.txt returned HTTP 404 on 2026-12-01; saved response headers accompany report. This does not constitute a reuse license.
- Homepage and Contact Info were reviewed. No explicit reuse license was found there.
- Contact page: https://www.eventseye.com/fairs/contact1.html
- Cookies policy linked by homepage returned 404 through the web lookup.
- Only the two listing pages were downloaded once; no detail-page crawl, scheduled sync or publication enabled.
- Confirm reuse terms with EventsEye before recurring collection or republication. No email was sent.

Before future integration: establish reuse permission; resolve editorial owner, date-only/timezone representation and official registration URLs; compare against existing Weldoo events; review provisional dates and conflicts; add source provenance to schema. Current local trial requires no migration.

Weldoo comparison completed 2026-12-01:
From app/: node scripts/eventseye/snapshot-weldoo.mjs
This separate step reads .env.local solely to perform paginated SELECT against the known production project. It writes a local snapshot with minimal event fields; no mutations or user data queries. Includes all course_events statuses and types, validates count and unique IDs. Do not share credentials or .env.local.
From workspace root:
python3 app/scripts/eventseye/prepare_import.py output/planning/eventseye-import-20261201
python3 app/scripts/eventseye/test_prepare_import.py
Result: 49 candidate fairs compared with 24 records (10 sector events), zero exact or possible duplicates detected. Not a guarantee against semantic aliases; source ID, normalized title, edition, similarity and date/city are checked. import-plan.json retains nearest existing match for audit and SHA256 input hashes. comparacio.html is the review report.
Plan is non-executable and intentionally contains no invented timestamps, descriptions or owner. Production recheck and an atomic provenance uniqueness constraint are mandatory before eventual inserts. Nothing has been inserted into Weldoo.

Local editorial draft preparation:
python3 app/scripts/eventseye/create_local_drafts.py output/planning/eventseye-import-20261201
python3 app/scripts/eventseye/test_local_drafts.py
Creates editorial-drafts.sqlite3, local-drafts.json (36 exact-date drafts), pending-dates.json (13 provisional records) and esborranys.html. Dates are exact in the source, not independently confirmed with organizers. Source hashes must match the comparison. Stable UUIDs and source keys prevent duplicates; editable editorial_json is preserved on rerun. No network, application DB writes or environment loading. These drafts are a separate local editorial queue, not entries in the running Weldoo app.

Official verification (2026-12-01):
Evidence: output/planning/eventseye-import-20261201/official-verification.json
python3 app/scripts/eventseye/apply_official_verification.py output/planning/eventseye-import-20261201 --today 2026-12-01
python3 app/scripts/eventseye/test_official_verification.py
36 reviewed: 28 future/ongoing drafts with verified official dates; 7 need official edition/identity confirmation; 1 excluded as past following correction. Five visitor registration forms verified accessible; none submitted. Others retain information/source URLs with explicit closed/stale/expired/unverified status, not actionable registration_url. Thirteen provisional rows/files untouched. Date corrections: Journee du Metal 2026-11-24, EMO end 2027-10-08, FABTECH Canada 2028-06-13 through 2028-06-15. All original source dates retained. Editorial metadata contains official_verification; rerunning the draft builder reapplies this evidence. Updated review: contrast-oficial.html and esborranys.html. Dates supported only for parent shows (Welding Poznan/ITM, Finntec/Teknologia) are held for identity confirmation, not auto-renamed. No PRO access in this stage.

Editorial copy and import rehearsal (from workspace root):
python3 app/scripts/eventseye/prepare_weldoo_package.py output/planning/eventseye-import-20261201
node app/scripts/eventseye/import-weldoo-drafts.cjs output/planning/eventseye-import-20261201/weldoo-drafts.json
The first command merges editorial-copy.json into verified drafts and writes the review fires-per-importar.html and import packet weldoo-drafts.json. The second uses a disposable local database with a School test owner and verifies fields, repeat imports and visibility. Select the editorial School account before a real import.
