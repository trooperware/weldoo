# Weldoo Database

This folder contains Supabase/Postgres migrations for the Weldoo MVP.

## Migration Order

1. `migrations/0001_initial_schema.sql`
   - Phase 1 tables, enums, foreign keys, constraints, and indexes.

2. `migrations/0002_row_level_security.sql`
   - Enables RLS on all Phase 1 tables.
   - Adds table grants for `anon` and `authenticated`.
   - Adds ownership, participant, public-read, and admin policies.
   - Adds immutable relationship triggers for private relationship tables.

3. `migrations/0003_profile_media_storage.sql`
   - Creates public Supabase Storage buckets for avatars and cover images.
   - Limits uploads to JPG, PNG, and WebP.
   - Restricts writes to each user's own storage folder.

4. `migrations/0004_feed_media_storage.sql`
   - Creates a public Supabase Storage bucket for post images.
   - Limits uploads to JPG, PNG, and WebP.
   - Restricts writes to each user's own storage folder.

## Design Notes

- `profiles.id` references `auth.users(id)` so each authenticated user has one primary profile.
- `professional_profiles`, `companies`, and `training_providers` hold type-specific fields.
- Phase 1 certifications are self-declared text arrays. Official verification is deferred to Phase 2.
- Feed, jobs, academy, contact requests, notifications, and moderation are modelled as separate vertical slices.
- Duplicate prevention is handled with unique constraints or partial unique indexes:
  - likes per post/profile
  - saved items per target/profile
  - one active connection per unordered profile pair
  - one open contact request per sender/recipient pair
  - job applications per job/applicant
  - course/event interests per course/profile
  - open reports per reporter/target
- `publication_status` is reused for posts, comments, jobs, and course/events to keep early state management simple.
- RLS is enabled in a separate migration so the data model and access model can be reviewed independently.
- Public reads are limited to active profiles and published feed/job/course data.
- Profile media files are publicly readable, but authenticated users can only write inside their own folder.
- Private data such as saved items, connections, contact requests, notifications, applications, and interests is limited to the owner or the involved parties.
- Admin access is routed through `current_profile_is_admin()` rather than broad public policies.
- Relationship IDs in connections, contact requests, job applications, and course/event interests are immutable after creation.

## Applying Locally

N07 prepares `migrations/0021_network_mutual_member_identity.sql` as an upgrade of 0019: unique organisation names/logos/URLs, safe account fallback for missing or ambiguous entities, and ordering by displayed identity before pagination. The RPC signature, graph permissions and counts remain unchanged. Check target migration history and `checks/n07-mutual-identity-preflight.sql` before activating mutual connections; see [N07 validation](../../docs/task-v21-n07-mutual-identity-validation.md). This migration has only been applied to temporary local PostgreSQL.

N04 prepares `migrations/0020_direct_message_continuity.sql` after the existing message migrations: deterministic direct-thread reuse, member identity/participant safeguards and explicit inbox grants. Apply only after checking target history and review `checks/n04-message-preflight.sql`; see [N04 validation](../../docs/task-v21-n04-people-message-validation.md). No remote database change was made during local development.

N03 adds `migrations/0019_network_mutual_connections.sql`, a bounded shared-connection RPC and accepted-edge indexes. It leaves participant RLS unchanged. Keep `WELDOO_NETWORK_MUTUALS_V21_ENABLED=false` until the target migration and permission checks pass; see [N03 validation](../../docs/task-v21-n03-network-connections-validation.md) and `checks/n03-network-preflight.sql`. Local sample previews do not apply this migration to Supabase.

For v21 professional roles and skills, apply `migrations/0017_professional_roles_skills.sql` after the existing migrations. It preserves legacy fields and adds an atomic owner-only save RPC using existing RLS. Keep the server setting `WELDOO_PROFILE_SKILLS_V21_ENABLED` false until the migration and target-environment checks pass. See [P02 validation and activation](../../docs/task-v21-p02-professional-roles-skills-validation.md).

Use Supabase CLI once configured:

```bash
supabase db reset
```

Or apply the SQL manually in a Supabase SQL editor during early prototyping.

## Development Seeds

Seed files live in `seeds/` and are intended for development/demo data only.

1. `seeds/0001_demo_jobs.sql`
   - Inserts realistic published welding-sector jobs.
   - Requires at least one existing company profile in `public.companies`.
   - Safe to run multiple times; it avoids duplicate jobs with the same title for the same company.

2. `seeds/0002_demo_academy.sql`
   - Inserts realistic published welding courses, webinars, workshops, and sector events.
   - Requires at least one existing training provider profile in `public.training_providers`.
   - Safe to run multiple times; it avoids duplicate academy items with the same title for the same provider.

3. `seeds/0003_demo_events.sql`
   - Inserts additional published sector events for the dedicated `/events` page.
   - Requires at least one existing training provider profile in `public.training_providers`.
   - Safe to run multiple times; it avoids duplicate events with the same title for the same provider.

4. `seeds/0004_demo_feed_posts.sql`
   - Inserts 36 realistic published welding-sector feed posts with demo comments, likes, and saved post records.
   - Requires at least one active profile in `public.profiles`; works best with several profile types already created.
   - Safe to run multiple times; it avoids duplicate posts, comments, likes, and saved records.
   - Useful for validating infinite feed loading because the default feed page size is 10 posts.

Apply seed SQL manually in the Supabase SQL editor after migrations are applied and the required profile type exists.

For v21 company and training provider status/business types, apply `migrations/0018_organisation_status_business_types.sql`. It adds fields without inferring legacy values, widens base-profile storage limits to match existing organisation forms, and provides an atomic owner-only RPC that retains entity IDs and existing RLS. Keep `WELDOO_ORGANISATION_PROFILE_V21_ENABLED` false until target-environment checks pass. It is independent of the P02 flag. See [P03 validation and activation](../../docs/task-v21-p03-organisation-status-business-types-validation.md).

For v21 Events discovery, `migrations/0022_events_discovery.sql` adds optional country/city/language, validated values, partial discovery indexes and `events_discovery_page` (SECURITY INVOKER; existing RLS). It does not infer or backfill geography from legacy location, widen ownership, or create registrations. Run `checks/0022_events_discovery_preflight.sql` and validate provider writes, published-only facets, paging and calendar with target Supabase/PostgREST before enabling server-only `WELDOO_EVENTS_DISCOVERY_V21_ENABLED=true`. With the flag false, E01 and legacy management queries remain usable without 0022. See [E02 validation](../../docs/task-v21-e02-events-filters-calendar-validation.md).

## V21 E04 Academy management permissions

`migrations/0023_academy_management_access.sql` narrows course/event writes to active, onboarded training-provider owners, preserves existing active-admin update/delete access, and prevents members from replacing the organizer or creator of an existing item. Public visibility is unchanged. It is compatible with the base schema independently of optional E02 columns, and has only been applied to disposable local PostgreSQL. Before deployment, verify target migration history, apply in the authorized migration sequence, run `checks/0023_academy_management_preflight.sql`, and check own/foreign/inactive/incomplete accounts through PostgREST. The UI/API checks run independently; database enforcement requires this migration. See [E04 validation](../../docs/task-v21-e04-event-management-validation.md).

## V21 E10 private event covers

`migrations/0024_event_covers.sql` requires 0023, independently of optional discovery migration 0022. It adds nullable `course_events.cover_path`, a format/type check, a partial lookup index and an asset/creator trigger. The private `event-covers` bucket accepts WebP up to 3 MiB. Storage policies allow active onboarded centres to insert in their own profile folder, read their private previews, and remove only unlinked assets; there is no UPDATE policy. Anonymous/member reads require a linked published sector event. Existing `course_events` permissions remain.

The server validates real still JPG/PNG/WebP bytes, dimensions and size, auto-orients/resizes within 1600 px and strips metadata using the explicit Sharp dependency. Images are served through the current session's Storage RLS with `private, no-store`; never use a public bucket URL or a shared image cache for drafts. Public illustrations remain when no valid image is available.

Keep `WELDOO_EVENT_COVERS_V21_ENABLED=false` until the authorized target migration sequence, `checks/0024_event_covers_preflight.sql`, real Supabase Storage upload/download and draft/published/archived guest/owner checks pass. Existing target Storage policies must also be inspected for broader overlapping access. This migration has only run in disposable local PostgreSQL with a Storage metadata/byte adapter; remote Supabase HTTP behavior is not certified. The main environment file is unchanged.

Replacing/removing a cover changes the saved association; uploaded but unlinked images remain private. There is no automated orphan cleanup or purge UI in E10. A retention/cleanup operation remains a separate operational follow-up. See [E10 validation](../../docs/task-v21-e10-event-cover-validation.md).

## V21 E11 event audience and expectations

`migrations/0025_event_audience_expectations.sql` adds non-null empty-default `audience_roles` and `expectations` arrays to `course_events`, without changing RLS, ownership or registration behavior. Audience uses the shared ten-role catalogue; empty means All roles, not restricted admission. SQL constraints enforce the role catalogue, one-dimensional unique non-null lists, up to 12 trimmed expectation points of 1–300 characters, and event-only content. Legacy rows retain empty defaults; no roles or expectation points are inferred. Pure immutable validation helpers read only their arguments. These fields are fetched by existing indexed ID/owner detail queries, not search predicates, so no additional index or discovery RPC change is introduced.

Keep server-only `WELDOO_EVENT_CONTENT_V21_ENABLED=false` until the authorized target migration sequence and `checks/0025_event_content_preflight.sql` pass, followed by real Supabase/PostgREST owner/foreign/visitor and publish/archive checks. Management requires 0023; 0025 works independently of optional 0022/0024. New writes are conditional on the flag and old edit clients preserve omitted fields; the disabled application continues without the columns. Only disposable local PostgreSQL was migrated. `.env.local` remains unchanged. See [E11 validation](../../docs/task-v21-e11-event-content-validation.md).

## V21 E12 structured agenda and speakers

`migrations/0026_event_agenda_speakers.sql` adds bounded `agenda_days`/`speakers` JSONB arrays with non-null empty defaults. An immutable argument-only validator and three constraints enforce exact object shapes, required trimmed title/name, optional trimmed time-range/role strings, row/length limits and sector-event-only content. Limit: 14 days (180-character title, 80-character time range), 24 speakers (120-character name, 180-character role/company). These are ordered embedded presentation records, not dated sessions, registrations, accounts or qualifications. Legacy `agenda` text remains intact.

`WELDOO_EVENT_PROGRAM_V21_ENABLED=false` is a separate server-only setting; `.env.local` is unchanged. With it off, queries omit the new columns and prior environments remain usable. With it on, existing ID/owner detail queries include bounded program data without additional queries or search indexes. Older edit requests that omit program fields preserve them. Omitted legacy agenda text is also preserved; an explicit empty string clears it. Generic Academy reads remain unchanged. Management uses 0023; optional 0022/0024/0025 are independent.

Only disposable local PostgreSQL has been migrated. Before target activation, review the authorized migration sequence, run `checks/0026_event_program_preflight.sql`, and verify own/foreign/visitor, publication/archive and legacy compatibility through actual Supabase/PostgREST. No target migration/deployment occurred. See [E12 validation](../../docs/task-v21-e12-event-program-validation.md).


## V21 E13 event street address

`migrations/0027_event_address.sql` adds nullable `event_address` and an event-only constraint: trimmed single-line text of 1–240 characters or NULL; physical events only (no online URL or Online location). No backfill, geocoding, RLS, ownership, index or discovery RPC changes. Venue `location` and existing discovery city/country stay separate. Management uses 0023; optional 0022/0024/0025/0026 are independent.

Keep server-only `WELDOO_EVENT_LOCATION_V21_ENABLED=false` until the authorized target migration sequence, `checks/0027_event_address_preflight.sql`, and real Supabase/PostgREST owner/foreign/visitor, draft/published/archived, clear and virtual-conversion checks pass. Flag-off queries/writes omit the new column. Older physical edit clients preserve omitted address; virtual edits with the flag on clear it, and clear discovery city/country when its flag is also on. Review deployment/rollback compatibility: an older flag-off client cannot convert a row with an address to virtual without clearing the address because SQL enforces physical-only data. Apply this data transition through the enabled version before rolling back, if needed. Only disposable local PostgreSQL has been migrated; no target changes or deployment. `.env.local` is unchanged. See [E13 validation](../../docs/task-v21-e13-event-location-validation.md).

## V21 E14 explicit virtual-event platform

`migrations/0028_event_platform.sql` adds nullable `event_platform` (`zoom`, `meet`, `teams`, `other`). The constraint permits it only on virtual sector events, requires an existing online URL when published, and bounds the associated http/https URL without authority credentials or whitespace. Drafts can choose the service before adding the link. No inference/backfill from URLs, external room creation, new RLS, grants, RPC, indexes or discovery queries. Existing indexed ID/owner reads fetch the bounded field. Management requires 0023; optional 0022/0024/0025/0026/0027 are independent.

Keep server-only `WELDOO_EVENT_PLATFORM_V21_ENABLED=false` until the authorized target migration sequence, `checks/0028_event_platform_preflight.sql`, and actual Supabase/PostgREST owner/foreign/visitor, draft/publish/archive, explicit clear, omitted-field and physical-conversion checks pass. Flag-off reads/writes omit the column. Enabled virtual edits preserve an omitted value; an explicit empty value or physical conversion clears it. Published edits and status publication validate a selected platform's meeting URL, including an older edit that omits the platform field. Legacy unclassified links remain valid and unlabelled; selecting a platform does not verify its URL's provider.

SQL keeps enforcing these invariants if the flag is rolled back: an older client must clear a selected platform through the enabled version before a physical conversion or a published edit removing its required URL. Only disposable local PostgreSQL has been migrated; no target migration/deployment. `.env.local` is unchanged. Weldoo room generation needs a separate integration; this field does not imply it. See [E14 validation](../../docs/task-v21-e14-event-platform-validation.md).

## V21 J02 Jobs discovery

`0029_jobs_discovery.sql` requires historical 0009 structured job columns and pg_trgm from the base schema. It adds bounded `jobs_discovery_page(jsonb,integer)` with SECURITY INVOKER, explicit public projections, filtered totals, deterministic 20-item pages and up to 200 published location choices. Existing RLS/ownership stay in force. Text search escapes wildcard characters; technical arrays use explicit case-insensitive values, OR within a group and AND across groups. GIN search/company-name and published-order indexes support discovery. No job rows/backfill change.

Keep `WELDOO_JOBS_DISCOVERY_V21_ENABLED=false` until the authorized migration sequence, `checks/0029_jobs_discovery_preflight.sql`, and target PostgREST/anonymous/member/error checks pass. Legacy mode remains available with the old 100-row limit; the new counts/paging are only claimed for the enabled path. This migration ran only in disposable local PostgreSQL.

## V21 J04 Jobs access

`0030_jobs_management_access.sql` requires historical 0009. It narrows management to active completed company owners and application insertion to active completed professionals, published Weldoo/both jobs and an unexpired inclusive UTC deadline. Existing active-admin management remains. Triggers protect job company/creator and prevent employers rewriting original application content; status/viewed/updated timestamps remain editable. Public reads are unchanged. API guards are independent; database enforcement requires this migration.

Apply only through the authorized target sequence after `checks/0030_jobs_management_preflight.sql`, policy-overlap review and real PostgREST tests for all roles, foreign ownership, deadlines and state changes. Only disposable local PostgreSQL was migrated. No deployment or remote write occurred.

## V21 J06 Jobs management pagination

`0031_jobs_management_pagination.sql` adds owner/creation/ID indexes for stable bounded job management and application lists. No policies, grants, functions or data changes. Run `checks/0031_jobs_management_pagination_preflight.sql` in the authorized target sequence before rollout and check query plans on realistic company sizes. Local disposable PostgreSQL only. API/session guards and existing RLS remain necessary: candidates may read their own application, which does not authorize access to the company management screen. Offset pages are capped at 9999, 20 rows plus one sentinel; evaluate cursor pagination before scale testing.

## V21 J07 Jobs technical requirements

`0032_jobs_technical_requirements.sql` requires 0009/0029 and adds explicit professional role codes, welder types, contextual welding positions and inspection methods. No legacy inference/backfill; arrays default empty. New catalogued role constraint, bounded nonempty technical values, partial GIN array/text indexes and separate SECURITY INVOKER RPC `jobs_discovery_technical_page`. Existing RPC, RLS and privileges remain unchanged. Exact OR within a technical group, AND across groups; existing process/material case-insensitive matching remains. Custom technical values are exact, including commas.

Keep `WELDOO_JOBS_TECHNICAL_V21_ENABLED=false` until the authorized 0032 migration, preflight and actual Supabase/PostgREST tests pass. New RPC can be enabled independently of the discovery flag but requires 0029 SQL helpers. Disabled reads omit new columns; writes reject new fields. Enabled old-client omissions preserve stored arrays; explicit empty lists clear them. Required certifications stay separate; no qualification is inferred. Roll back the flag without dropping data. Only disposable PostgreSQL was migrated, not a remote target.

## V21 J08 Salary period

`0033_jobs_salary_period.sql` requires 0032 (and its prerequisites). Adds nullable explicit hour/month/year; existing amounts remain unclassified. New SECURITY INVOKER salary RPC preserves technical filtering and projects hidden amounts as null. Bands use overlap of the stored amount interval, lower inclusive/upper exclusive, for visible annual EUR only; open bounds remain open, including zero/INT_MAX. No currency conversion or period inference. Partial annual-EUR index. Existing table permissions/RLS are unchanged: salary_visible is a public-display control in the historical table, not a new confidentiality boundary for direct table reads.

Keep `WELDOO_JOBS_SALARY_V21_ENABLED=false` until authorized 0033/preflight and actual PostgREST checks. It also requires the technical flag to be enabled; otherwise it stays inactive. Flag-off selects/writes omit the new column and reject submitted salaryPeriod. Old-client omitted period preserves it; explicit empty clears. Amounts still use the existing integer model. Only disposable local databases were migrated; no remote actions.

## V21 Academy A02–A06 discovery and management

`0034_academy_discovery.sql` requires the historical schema/trigram extension. It adds explicit optional course roles/language, constraints, public discovery indexes and the SECURITY INVOKER `academy_discovery_page` RPC. No metadata is inferred from Events or legacy text. `0035_academy_management_pagination.sql` adds stable owner/course and interest ordering indexes; management guards/RLS still require 0023. No policies or shared rows change in0034/0035.

Keep `WELDOO_ACADEMY_DISCOVERY_V21_ENABLED=false` until0034 is applied through an authorized migration sequence and `checks/0034_academy_discovery_preflight.sql` passes in that target. Also run `checks/0035_academy_management_preflight.sql` for the management indexes. Feature-off reads/writes omit new metadata and retain the older bounded100 catalogue; feature-on discovery returns real totals and12 rows per page. Failure does not fall back to an incomplete catalogue. Reverting the flag preserves stored data.

Only disposable local PostgreSQL has been migrated and checked. Local SQL/RLS tests do not certify real PostgREST embedding/projections, schema-cache readiness or production query plans. Verify those, real session roles/foreign ownership and retained activity after draft/republish in an explicitly authorized target before rollout. No deployment or remote migration is part of A06. Existing Events flags remain independent; course metadata must not be inferred from event audience or language.

### V23 profile photo (0037)

`0037_profile_photo_v23.sql` adds the authenticated, atomic `save_profile_photo_v23` operation. It changes only the current member's avatar and, for Company/School, their single owned entity logo. Other profile data is preserved. The new `/api/profile/photo` handler validates and re-encodes an input of up to 5 MB to WebP below the existing 2 MB avatar bucket limit, using a new owned object path.

Saving remains off unless `WELDOO_PROFILE_PHOTO_V23_ENABLED=true` is explicitly configured after the migration is verified in the target environment. Preview/Cancel do not upload. No shared migration has been applied by the V23 review. Test the SQL in a disposable database with `scripts/test-v23-profile-photo-sql.cjs` and the HTTP contract with `scripts/test-v23-profile-photo.cjs`. Uncertain network outcomes are not followed by deletion of a potentially referenced object.

### V23 cover position and removal (0038)

`0038_profile_cover_v23.sql` adds bounded horizontal/vertical cover positions to profiles, companies and schools. Its authenticated atomic function updates only the current owner's cover and position, synchronising their single owned organisation. Removing a cover clears its references and resets the position; it does not delete old stored files. Existing URLs can be repositioned; replacements must use the owner's generated cover path.

Keep `WELDOO_PROFILE_COVER_V23_ENABLED=false` until 0038 is verified on the destination. While off, readers do not select new columns and the save endpoint returns 409 without uploading. Preview and Cancel remain local. The handler re-encodes validated inputs of up to 5 MB and limits output to the existing covers bucket size. Run `scripts/test-v23-profile-cover.cjs` and the isolated SQL suite `scripts/test-v23-profile-cover-sql.cjs` before activation. No shared migration has been applied during this review.

V23 P07: `0039_profile_status_v23.sql` adds professional status and an owned status-only RPC for all three member types. Requires existing organisation details migration. Enable `WELDOO_PROFILE_STATUS_V23_ENABLED` only after migration validation. Existing availability is preserved; initial Open to work is copied once.

V23 P08: `0040_profile_experience_v23.sql` guarda Experience profesional como lista ordenada validada mediante RPC de propietario. Activar `WELDOO_PROFILE_EXPERIENCE_V23_ENABLED` solo después de verificar la migración.

V23 P09: `0041_profile_education_v23.sql` guarda Education & Certifications como lista ordenada validada del profesional. Activar `WELDOO_PROFILE_EDUCATION_V23_ENABLED` después de verificar migración. Se conserva la lista histórica de certificaciones independiente.

V23 AC04: migration 0042_activity_reaction_types_v23.sql adds the exact four prototype reaction symbols to existing Likes, with historical Likes defaulting to 👍. Enable WELDOO_ACTIVITY_REACTIONS_V23_ENABLED only after validation. No reaction picker or additional write endpoint is introduced; existing ownership/uniqueness policies continue to apply.

### Organisation profile sections (V23)

Migration `0068_organisation_sections_v23.sql` adds School sector and the owner-scoped
`save_organisation_section_v23` function. Enable
`WELDOO_ORGANISATION_SECTIONS_V23_ENABLED=true` only after applying it. The flag
defaults to false; legacy forms remain available while disabled. Header saves include
business types; About saves preserve them. Both sync the edited identity fields to the
owner base profile in the same transaction and preserve unrelated organisation data.
Duplicate legacy organisations fail safely until resolved.
Public URL slugs, Founded and Tagline have no existing persisted source and are not
synthesized or exposed as extra editing fields. No remote migration is applied by
the local tests.

Run `node --test scripts/test-v23-organisation-sections.cjs` for API validation and
`node scripts/test-v23-organisation-sections-sql.cjs` with `PGLITE_PACKAGE_PATH` set
to an installed PGlite package for isolated PostgreSQL persistence checks.
