# Weldoo App

Weldoo is a responsive web app for a vertical professional network for welders,
industrial companies, and training providers.

This project is the production-oriented Next.js foundation. Product features
should be implemented sprint by sprint using the documents in `docs/`.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- ESLint
- `src/` project structure

Planned integrations:

- Supabase for Postgres, Auth, Storage, and RLS
- OpenAI API for assistive product features
- Resend for transactional email
- Sentry and PostHog for production observability

## Local Setup

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Run checks:

```bash
npm run lint
npm run build
```

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Required for Supabase:

- `NEXT_PUBLIC_APP_URL`: public app URL used for Supabase email redirects.
- `NEXT_PUBLIC_SUPABASE_URL`: public Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public anon key used by browser and server clients.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key for future privileged backend tasks. Do not use it in client components.

Auth routes:

- `/auth/sign-in`
- `/auth/sign-up`
- `/auth/forgot-password`
- `/auth/reset-password`
- `/dashboard` protected placeholder route
- `/onboarding` protected onboarding route
- `/profile/edit` protected professional profile edit route

OAuth:

- Google and LinkedIn OAuth use Supabase Auth.
- Configure provider credentials and `/auth/callback` redirect URLs in Supabase for each environment.
- See `docs/task-auth-004-oauth-login-validation.md` for setup and QA steps.

Development healthcheck:

```text
http://localhost:3000/api/dev/health
```

The healthcheck is available only outside production and reports whether Supabase environment variables are configured.

## Important Note

The scaffold was created with `create-next-app`, but dependency installation
may require network access to npm. If `npm install` fails because the registry
is unavailable, retry once network access is available.

## Project Structure

```text
src/
  app/                  App Router routes and layouts
  components/
    ui/                 Shared UI primitives
    feed/               Feed-specific components
    profiles/           Profile-specific components
    jobs/               Job-specific components
    academy/            Academy/event components
  lib/
    auth/               Auth helpers
    permissions/        Authorization helpers
    supabase/           Supabase clients
    validators/         Zod schemas and form validators
  server/
    actions/            Server actions
    mutations/          Data mutations
    queries/            Data queries
  db/
    migrations/         SQL migrations
  types/                Shared TypeScript types
```

## Sprint 0 Checklist

- [x] Confirm stack and environment variables.
- [x] Extract design tokens from the prototype.
- [x] Create base UI components.
- [x] Design the initial Supabase schema.
- [x] Add Supabase client/server utilities.
- [x] Add RLS policies.
- [x] Validate the app shell on desktop and mobile.

## Documentation

For prototype v21 adaptation, start with the [area plan and detailed Base and Home tasks](docs/weldoo-v21-implementation-plan-es.md). It distinguishes code already present from pending functionality and validation, and defines the current execution order. The [integrated Base and Home review](docs/task-v21-h08-base-home-validation.md) records local evidence and remaining live validation. Profile has five separate units; [P01 header and About review](docs/task-v21-p01-profile-header-about-validation.md) records the completed local review and remaining persistence checks. [P02 roles and skills review](docs/task-v21-p02-professional-roles-skills-validation.md) records local PostgreSQL validation and the migration/rollout steps. [P03 organisation status and business types review](docs/task-v21-p03-organisation-status-business-types-validation.md) records atomic persistence, compatibility, permissions, responsive review and independent migration/rollout steps. [P04 own-profile tabs review](docs/task-v21-p04-own-profile-tabs-validation.md) records role-specific created content, applications, saved items, interests, private query protection and responsive navigation. [P05 integrated Profile review](docs/task-v21-p05-profile-integrated-validation.md) closes local integration and records real professional read-only navigation, while remote saves, organisation sessions and rollout remain pending. [N01 Network composition and cards](docs/task-v21-n01-network-composition-cards-validation.md) was validated by the user. [N02 technical filters](docs/task-v21-n02-network-technical-filters-validation.md) is implemented and locally reviewed, awaiting user validation; it includes a complete sample preview and respects P02 rollout for real data. [N03 invitations, connections and mutual contacts](docs/task-v21-n03-network-connections-validation.md) was validated by the user. Migration 0019 and its independent activation remain pending. [N04 People and Message continuity](docs/task-v21-n04-people-message-validation.md) was validated by the user: accepted People, read-only entry into existing messages, confirmed disconnection and direct-thread safeguards. Migration 0020 remains local. [N05 integrated Network and People review](docs/task-v21-n05-network-people-integrated-validation.md) is complete locally and awaits user validation; it covers role/visitor navigation, connection transitions, message history reuse and independent activation limits. The subsequent design/changelog review identified remaining visual differences. [N06 People visual alignment](docs/task-v21-n06-people-visual-validation.md) was validated by the user. [N07 mutual organisation identity](docs/task-v21-n07-mutual-identity-validation.md) was validated by the user; migration 0021 remains pending in Supabase. [N08 Network responsive grid](docs/task-v21-n08-network-responsive-validation.md) was validated by the user. [N09 Network filter composition and active state](docs/task-v21-n09-network-filter-design-validation.md) was validated by the user. [N10 Network Message width](docs/task-v21-n10-network-message-width-validation.md) was validated by the user. [N11 final Network and People review](docs/task-v21-n11-network-people-final-review.md) was validated by the user; no new issues were found within that scope. Destination migrations, activation and remote verification remain pending, with navigation and Events still separate.

The `docs/` folder contains:

- Functional MVP specification.
- Effort estimate.
- Codex task plan.
- Validation units.
- Vercel staging deployment guide: `docs/task-5-8-vercel-staging-deploy.md`.
- [Current v21 through N02 release preparation](docs/release-v21-n02-deploy-preparation.md): candidate scope, environment checks, migration activation and Preview sequence.

## Private site access

Set the server-only `SITE_PASSWORD` environment variable to a random password
of 20–256 characters to enable the shared password gate. A generated password
has been saved in the ignored `.env.local` for local development. Never use a
`NEXT_PUBLIC_` prefix or commit the password.

For Vercel, add `SITE_PASSWORD` in the project's environment variables for each
Preview/Production environment you want protected, then redeploy. Local `.env.local`
is not uploaded automatically. Remove or empty the variable and redeploy to
make the site public again. A nonempty password shorter than 20 characters
fails closed with a 503 response.

Visitors see `/site-access` before the app loads. Successful entry restores their
original page and sets an HTTP-only, SameSite=Lax browser-session cookie (Secure
on HTTPS), with a signed 12-hour expiry. Browser session restore can keep the
cookie, but cannot extend the signed expiry. Changing the password and redeploying
invalidates existing sessions. The gate is separate from the existing Supabase
account login and authorization.

All site pages, API routes, public files, and optimized images are gated.
Next.js compiled static assets remain accessible so framework assets can load;
do not embed private content or secrets in client bundles. Direct Supabase URLs
and other external services are governed by their own access policies, not this
gate. Responses passing through the enabled gate are marked private/no-store.
Use a generated password: this gate does not implement a distributed login rate
limiter.

Run the security regression checks with Node 22.6+:

```bash
node --experimental-strip-types --test tests/site-access.test.mjs
```

To check native browser form submissions (including the `Origin` header and
wrong-password retries), run the browser regression with Playwright and Google
Chrome available:

```bash
node --experimental-strip-types tests/site-access.browser.mjs
```

If Playwright is installed outside this project, set `PLAYWRIGHT_MODULE` to its
module path. The test starts an isolated local server with a test-only password.

[B03 My Activity menu and role navigation](docs/task-v21-b03-my-activity-menu-validation.md) completes the local menu transition and adds private `/activity` with persisted posts, comments, reactions and saved posts. It was validated by the user on 17 October 2026. Company/training management remains accessible through the owner profile tabs; no new migration or deployment is included.

[E01 Events composition and cards](docs/task-v21-e01-events-composition-validation.md) was validated by the user on 17 October 2026. Responsive cards, organizer identity, detail links, UTC date consistency and recoverable listing states are covered; advanced filters/calendar remain E02. No deployment or remote migration is included.

[E02 Events filters and calendar](docs/task-v21-e02-events-filters-calendar-validation.md) was validated by the user on 17 October 2026. Migration 0022 adds optional explicit country/city/language and an invoker RPC for filtering before pagination, complete calendar day counts and published-only facets. Keep `WELDOO_EVENTS_DISCOVERY_V21_ENABLED=false` until migration, preflight and target-environment checks pass. No remote migration or deployment was performed.

[E03 Event detail, saves and interest](docs/task-v21-e03-event-detail-actions-validation.md) was validated by the user on 17 October 2026. The detail uses real agenda, price and capacity, with explicit missing data. Members can save/unsave and express/withdraw interest with persisted own-account state, recoverable failures and styled confirmation. Interest never confirms registration, attendance, a place or payment. Existing Academy actions share these handlers/components. No new migration or remote deployment.

[E04 Event management and creation permissions](docs/task-v21-e04-event-management-validation.md) was validated by the user on 17 October 2026. Creation remains limited to active, onboarded training-provider owners. Events links into the existing manager with a sector event selected. The API validates ownership, session changes, publication fields and stale status; the editor uses UTC and recoverable errors. Migration 0023 narrows database writes and protects organizer/creator identity; it has only been applied to disposable local PostgreSQL. Run its preflight and permission checks before a future deployment.

[E05 Events/profile continuity and integrated close](docs/task-v21-e05-events-integrated-validation.md) is implemented and reviewed locally, awaiting user validation. Own Events uses the same UTC ranges and virtual locations as discovery/detail, supports confirmed save/interest removal, preserves independent profile pages on return, and opens the exact owned item in management. Three member roles plus visitor were reviewed across Home/Network/Profile/Events. No new migration or deployment; target activation of 0022/0023 remains pending.

[E06 My Events visual alignment](docs/task-v21-e06-my-events-visual-validation.md) was validated by the user on 17 October 2026. It replaces nested cards with compact rows, orders Created/Saved/Interested, moves accessible actions to the right and adds exact owner-scoped totals independent of pagination. Existing permissions, confirmations and profile/detail/editor returns remain. No new migration, environment change or deployment.

[E07 Events filter composition and behavior](docs/task-v21-e07-events-filter-design-validation.md) was validated by the user on 17 October 2026. The grouped toolbar uses selectable popovers, persistent active states, immediate choices, debounced search and view icons. Location remains inside City; filtering stays on the server with URL, calendar and detail continuity. Controls retain focus across responses, and panels fit mobile/desktop viewports. Discovery activation remains unchanged. The [Events fidelity review](docs/review-v21-events-prototype-changelog.md) still tracks detail, creation form and additional prototype features. No new migration or deployment.

[E08 Event detail visual alignment](docs/task-v21-e08-event-detail-visual-validation.md) was validated by the user on 17 October 2026. The detail now has a true 1128 px card, a 21:7 hero with readable overlay, a 320 px action panel and prototype section/price styling. Long titles and locations grow the hero safely, with a single column up to 860 px; artwork colors remain consistent with the listing. Save/interest behavior, permissions and contextual return links remain. No new migration, environment change or deployment. E09 creation form was authorized next.

[E09 Dedicated event creation form](docs/task-v21-e09-event-creation-form-validation.md) was validated by the user on 18 October 2026. `/events/create` provides format cards, persisted event fields, UTC dates/times, tags, agenda and separate draft/publish actions. The protected creation endpoint fixes organizer/type on the server and uses a request UUID to prevent duplicate events after uncertain responses. Discovery/profile links preserve their context, old creation links redirect, and the existing manager still edits the exact owned item. Cover data was added in E10 and audience/highlight data in E11; speaker data was added in E12. No migration, dependency, environment change or deployment.

[E10 Event covers](docs/task-v21-e10-event-cover-validation.md) was validated by the user on 18 October 2026. Optional upload, replacement and confirmed removal persist through creation/management into cards and the detail, with an illustration fallback. Private Storage and session RLS protect drafts; server-side byte validation normalizes still JPG/PNG/WebP to WebP. Migration 0024 and the separate default-off cover flag require target checks before activation. Sharp is now an explicit dependency. No deployment or remote migration.

[E11 Event audience and expectations](docs/task-v21-e11-event-content-validation.md) was validated by the user on 18 October 2026. Creation and management share role chips and optional ordered expectation points, persisted in drafts and published details. All roles is the default; audience is descriptive and does not gate access or interest. Optional migration 0025 and a separate default-off content flag preserve older environments/clients. No new dependency, deployment or remote migration.

[E12 Structured event agenda and speakers](docs/task-v21-e12-event-program-validation.md) was validated by the user on 18 October 2026. Shared creation/management controls persist ordered days (title/time range) and speakers (name/role/company) into the published detail. Legacy agenda text remains editable and visible; omitted program fields are preserved by older clients. Optional migration 0026 and a separate default-off flag keep previous environments usable. No new dependency, deployment or remote migration.

[E13 Event location and address](docs/task-v21-e13-event-location-validation.md) was validated by the user on 18 October 2026. Optional street address, live Maps search link and published detail complement the existing venue/city/country. Virtual saves clear physical address and, with discovery enabled, city/country. Migration 0027 and a separate default-off flag; no remote migration or deployment.

[E14 Virtual event platform](docs/task-v21-e14-event-platform-validation.md) is implemented locally, awaiting user validation. Optional explicit Zoom/Google Meet/Teams/Other platform, editable alongside the existing meeting URL and shown in published details. Legacy URLs remain unclassified; Weldoo room generation is unavailable. Migration 0028 and a separate default-off flag; no remote migration, dependency or deployment.

Local v21 work continues under the user’s 18 October authorization to proceed without acceptance between units. E15–E17 and J01–J04 are implemented/reviewed locally, with user acceptance pending. See the [running task/time report](docs/v21-continuous-work-report.md) and [continuation notes](docs/v21-continuous-work-handoff.md). No deployment or remote migration.
