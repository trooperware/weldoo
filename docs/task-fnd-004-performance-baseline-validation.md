# FND-004 - Performance baseline

## Scope

Create a first performance baseline for the current Weldoo MVP and apply safe, lightweight improvements before deeper production profiling.

## Implemented improvements

- Reused the authenticated user/profile already loaded by `requireCompletedOnboarding()` when building the app shell on authenticated management pages.
- Avoided duplicate `auth.getUser()` and `profiles` reads on company jobs, company applications, saved jobs, training provider academy, academy interests, contact requests, and LinkedIn import pages.
- Reduced duplicate public profile work by reusing the current Supabase server client when checking the signed-in user and app shell state.
- Added a partial index for unread contact request counts:
  - `contact_requests_unread_recipient_created_at_idx`
  - Optimizes the header message badge query filtering by `recipient_profile_id`, `read_at is null`, and `archived_at is null`.

## Baseline findings

- The app shell is rendered on most authenticated pages and should be treated as a shared performance surface.
- The header unread-message badge is a recurring database count query. The new partial index should be checked in Supabase query logs after deployment.
- Feed, Network, Jobs, Academy, and Events pages are still the main pages to profile on Vercel because they combine app shell data with list queries.
- Supabase region latency can dominate server-rendered page time if the Vercel deployment region and Supabase project region are far apart.
- Supabase Storage images can affect perceived performance on profile, feed, jobs, and academy pages. Image size and cache headers should be reviewed before production traffic.

## Database and RLS impact

- No RLS policy changed.
- The migration only adds a read-performance index.
- Data ownership and persistence behavior remain unchanged.

## Manual validation

1. Apply migration `0005_performance_baseline_indexes.sql` in Supabase before testing production.
2. Sign in with a user that completed onboarding.
3. Open `/`, `/network`, `/jobs`, `/academy`, `/events`, `/contact-requests`, `/saved/jobs`, and `/settings/linkedin-import`.
4. Confirm the header still shows the correct avatar/profile menu and unread contact request count.
5. Confirm company/training-provider management pages still load for the correct role and redirect other roles.
6. Open one professional, company, and training provider public profile and confirm owner actions and contact actions still behave correctly.
7. After Vercel deploy, compare:
   - Vercel function duration per route.
   - Supabase query logs for repeated `profiles` and unread contact request count queries.
   - Browser Network timing for the first document request and Supabase Storage images.

## Follow-up performance tests

- Add production-like seed data before load testing Feed and Network.
- Measure server render time with Vercel regions aligned to the Supabase project region.
- Add route-level pagination limits where any list grows beyond MVP seed sizes.
- Consider denormalized counters only after real query logs show count queries remain a bottleneck.
