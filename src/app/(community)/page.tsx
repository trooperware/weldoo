import { feedVideoEnabled } from "@/lib/feed/video";
import Link from "next/link";

import { FeedList } from "@/components/feed/feed-list";
import { PostComposer } from "@/components/feed/post-composer";
import { Button } from "@/components/ui";
import { getAppShellIdentity } from "@/lib/auth/session";
import { HomeProfileCard } from "@/components/feed/home-profile-card";
import { getHomeProfileIdentity } from "@/lib/home/profile-card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFeedPage } from "@/lib/feed/queries";

function getProfileTypeLabel(profileType?: string | null) {
  if (profileType === "company") return "Company";
  if (profileType === "training_provider") return "School";
  if (profileType === "professional") return "Professional";
  return "Weldoo Community";
}

function getEditProfileHref(profileType?: string | null) {
  if (profileType === "company") return "/company/edit";
  if (profileType === "training_provider") return "/training-provider/edit";
  return "/profile/edit";
}

export default async function Home() {
  const appShellAuth = await getAppShellIdentity();
  const identityPromise = appShellAuth
    ? createSupabaseServerClient().then(client => getHomeProfileIdentity(client, appShellAuth)).catch(() => null)
    : Promise.resolve(null);
  let feed: Awaited<ReturnType<typeof getFeedPage>>;
  let feedLoadError: string | undefined;
  try {
    feed = await getFeedPage(1, appShellAuth?.profileId);
  } catch {
    feed = { items: [], hasNextPage: false, page: 1 };
    feedLoadError = "Could not load posts. Please try again.";
  }
  const identity = await identityPromise;
  const displayName = appShellAuth?.displayName?.trim() || "Weldoo member";
  const initial = appShellAuth ? displayName.slice(0, 1).toUpperCase() : "W";
  const profileTypeLabel = getProfileTypeLabel(appShellAuth?.profileType);
  const profileActionHref = !appShellAuth
    ? "/auth/sign-in"
    : !appShellAuth.onboardingCompleted
      ? "/onboarding"
      : getEditProfileHref(appShellAuth.profileType);

  return (
    <>
      <main className="px-0">
        <section aria-label="Community feed" className="torch-page-grid three-columns">
          <HomeProfileCard auth={appShellAuth} identity={identity} profileActionHref={profileActionHref} profileTypeLabel={profileTypeLabel}/>

          <div className="flex min-w-0 flex-col gap-torch-12 torch-mobile:gap-0">
            {appShellAuth?.onboardingCompleted ? (
              <PostComposer videoPublishingEnabled={feedVideoEnabled()}
                avatarUrl={appShellAuth.avatarUrl}
                displayName={displayName}
                initial={initial}
              />
            ) : (
              <section className="rounded-weldoo-md border border-weldoo-border-light bg-white p-torch-16 shadow-weldoo-sm">
                <h2 className="text-base font-bold text-weldoo-ink">{appShellAuth ? "Complete your profile" : "Join the feed"}</h2>
                <p className="mt-torch-8 text-sm leading-torch-1-4 text-weldoo-muted">
                  {appShellAuth
                    ? "Add your profile details to start sharing with the community."
                    : "Sign in to publish welding updates, shop notes, training content, and opportunities."}
                </p>
                <Link
                  className="mt-torch-16 inline-flex h-10 items-center justify-center rounded-weldoo-sm bg-torch-gradient-indigo px-torch-16 text-sm font-semibold text-white shadow-weldoo-md transition hover:brightness-105"
                  href={profileActionHref}
                >
                  {appShellAuth ? "Complete profile" : "Sign in"}
                </Link>
              </section>
            )}

            <FeedList
              initialFeed={feed}
              initialError={feedLoadError}
              key={appShellAuth?.profileId ?? "visitor"}
              viewerAvatarUrl={appShellAuth?.avatarUrl}
              viewerDisplayName={appShellAuth ? displayName : undefined}
              viewerHeadline={appShellAuth?.headline}
              viewerInitial={initial}
            />
          </div>

          <aside aria-label="Invite members" className="hidden min-w-0 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:block">
            <section aria-labelledby="home-invite-title" className="rounded-weldoo-md border border-weldoo-border-light bg-white px-torch-20 py-torch-24 shadow-weldoo-sm transition-shadow hover:shadow-weldoo-md">
              <h2 id="home-invite-title" className="text-size-body font-bold text-weldoo-ink">Invite members</h2>
              <p className="mb-torch-16 mt-torch-12 text-size-meta leading-torch-1-4 text-weldoo-muted">
                Know a welder or inspector who&apos;d benefit from Weldoo? Invite them and build your network.
              </p>
              <label className="sr-only" htmlFor="home-invite-email">Colleague&apos;s email</label>
              <input
                aria-describedby="home-invite-availability"
                className="mb-torch-8 h-[35px] w-full rounded-weldoo-sm border-[1.5px] border-[var(--torch-border)] bg-white px-torch-12 text-[13px] text-weldoo-slate placeholder:text-weldoo-muted disabled:cursor-not-allowed disabled:opacity-60"
                disabled
                id="home-invite-email"
                placeholder="colleague@company.com"
                type="email"
              />
              <Button aria-describedby="home-invite-availability" className="h-[33px]! w-full rounded-torch-sm! px-torch-12 text-[12.5px]! shadow-none!" disabled>
                Send invitation
              </Button>
              <p className="mt-torch-10 text-center text-xs leading-torch-1-4 text-weldoo-muted" id="home-invite-availability">
                Invitations will be available soon.
              </p>
            </section>
          </aside>
        </section>
      </main>
    </>
  );
}
