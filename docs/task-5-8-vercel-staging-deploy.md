# Task 5.8 - Vercel staging deploy

This document records Weldoo's initial shared Vercel setup. For the existing project's next release, follow the [current release preparation](release-v21-n02-deploy-preparation.md); do not create a duplicate project or push directly to the production branch as a staging step.

## Deployment Shape

- Repository: `trooperware/weldoo`; `package.json` is at its root.
- Vercel Root Directory: repository root (`.`), not `app`.
- Framework Preset: `Next.js`
- Install Command: `npm ci`
- Build Command: `npm run build`
- Output Directory: leave default for Next.js
- Runtime: Node.js `24.x`, matching `package.json` and `.nvmrc`.

The local checkout lives in the workspace's `app/` folder, but that folder is itself the Git repository root. GitHub was checked on 17 October 2026: its root contains `package.json`, `src/` and `public/`. Do not configure an additional `app` subdirectory in Vercel. For v21 deployment and migration activation, use the [current release preparation](release-v21-n02-deploy-preparation.md).

## Required Vercel Environment Variables

Add these variables in Vercel Project Settings -> Environment Variables.

```text
NEXT_PUBLIC_APP_URL=https://your-vercel-domain.vercel.app
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Server-only:

```text
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Do not expose `SUPABASE_SERVICE_ROLE_KEY` in client components. It must remain server-only.

OAuth provider client IDs and secrets are configured in Supabase Auth provider settings, not in Vercel.

## Supabase Auth URL Configuration

In Supabase, open Authentication -> URL Configuration.

Set Site URL:

```text
https://your-vercel-domain.vercel.app
```

Add Redirect URLs:

```text
https://your-vercel-domain.vercel.app/**
https://*.vercel.app/**
http://localhost:3000/**
http://127.0.0.1:3000/**
```

Notes:

- The app sends explicit `emailRedirectTo` values for sign-up confirmation and password reset.
- Supabase requires those redirect URLs to be allow-listed.
- The wildcard Vercel URL is useful for preview deployments, but production should still have the exact production URL.

## Supabase Database and Storage

For a new database, apply all migrations in `src/db/migrations/` in numeric order through 0018. The original storage setup consists of:

1. `src/db/migrations/0001_initial_schema.sql`
2. `src/db/migrations/0002_row_level_security.sql`
3. `src/db/migrations/0003_profile_media_storage.sql`
4. `src/db/migrations/0004_feed_media_storage.sql`

An existing database must only receive missing migrations, after checking its history/schema. Do not rerun 0001–0016 or reset the shared database. The v21 candidate has independent server flags for migrations 0017/0018; leave both false until their target-environment checks pass. The [release preparation](release-v21-n02-deploy-preparation.md) records the observed target state.

Storage buckets created by migrations:

- `avatars`
- `covers`
- `post-images`

All three buckets are public-read and authenticated-user write restricted by user folder.

Optional demo data:

1. `src/db/seeds/0001_demo_jobs.sql`
2. `src/db/seeds/0002_demo_academy.sql`
3. `src/db/seeds/0003_demo_events.sql`

Seeds require at least one relevant owner profile:

- Jobs require a company profile.
- Academy/events require a training provider profile.

## Pre-Deploy Local Checks

Run from `app/`:

```bash
npm ci
npm run lint
npm run build
```

The production health route `/api/dev/health` intentionally returns 404 in production.

## Initial Vercel Project Setup

1. Push the current repository to GitHub/GitLab/Bitbucket.
2. In Vercel, create a new project from the repository.
3. Use the repository root (`.`) as Root Directory.
4. Confirm Framework Preset is `Next.js`.
5. Add the required environment variables.
6. Deploy.
7. Copy the generated Vercel URL.
8. Set `NEXT_PUBLIC_APP_URL` in Vercel to that URL.
9. Add the same URL to Supabase Auth Site URL and Redirect URLs.
10. Redeploy after changing environment variables.

## OAuth Provider Callback Setup

For Google and LinkedIn, the callback registered in the external provider console must be the Supabase callback URL, not the Weldoo app URL:

```text
https://your-project-ref.supabase.co/auth/v1/callback
```

For the current Supabase project this is:

```text
https://wukwwzuoqqectjpknkds.supabase.co/auth/v1/callback
```

Supabase then redirects back to Weldoo through the allow-listed app URLs above, such as:

```text
https://your-vercel-domain.vercel.app/auth/callback
http://localhost:3000/auth/callback
http://127.0.0.1:3000/auth/callback
```

## Post-Deploy Smoke Test

Use the deployed URL and test:

1. Home/feed loads without server error.
2. Sign up with a new email.
3. Email confirmation redirects to `/auth/callback?next=/onboarding`.
4. Onboarding can be completed.
5. Sign in redirects completed users to `/`.
6. Profile edit saves data.
7. Avatar and cover uploads work.
8. Feed post creation works.
9. Feed image upload works.
10. Network page loads and excludes the logged-in profile.
11. Contact request flow works.
12. Jobs listing loads demo/real data.
13. Save job and saved jobs page work.
14. Job application flow works.
15. Academy listing and detail load.
16. Course/event interest registration works.
17. Events listing loads `sector_event` items.
18. Event detail loads both in-person and virtual events.
19. Training provider Academy management works for provider users.
20. Sign out works.

## Known Staging Limitations

- Integrated live video is not part of Phase 1.
- Advanced real-time notifications are not part of Phase 1.
- Admin area is planned for Sprint 6 and is not required for the first staging deploy.

## Official References

- Vercel project settings: https://vercel.com/docs/project-configuration/project-settings
- Vercel Next.js deployments: https://vercel.com/docs/concepts/next.js/overview
- Supabase redirect URLs: https://supabase.com/docs/guides/auth/redirect-urls
