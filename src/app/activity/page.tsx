import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { FeedPostCard } from "@/components/feed/feed-post-card";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { getAppShellAuth } from "@/lib/auth/session";
import { ACTIVITY_FILTERS, activityHref, getMyActivityPage, parseActivitySelection } from "@/lib/activity/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import { profileTabHref } from "@/lib/profile/tabs";
import { formatPostDate } from "@/lib/feed/post-date";

export const metadata: Metadata = { title: "My Activity | Weldoo", robots: { index: false, follow: false } };
const labels = { posts: "Posts", comments: "Comments", reactions: "Reactions", saved: "Saved" };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const auth = await getAppShellAuth();
  if (!auth) redirect("/auth/sign-in?redirectTo=%2Factivity");
  if (!auth.onboardingCompleted) redirect("/onboarding");
  if (auth.status !== "active") redirect("/auth/sign-in?redirectTo=%2Factivity");
  const selection = parseActivitySelection(await searchParams);
  let activity: Awaited<ReturnType<typeof getMyActivityPage>> = null;
  let failed = false;
  if (!selection.invalid) {
    try { activity = await getMyActivityPage(await createSupabaseServerClient(), selection.filter, selection.page); }
    catch { failed = true; }
    if (!failed && (!activity || activity.ownerId !== auth.profileId)) redirect("/auth/sign-in?redirectTo=%2Factivity");
  }
  // Multiple comments on one post share a single card and its comment controls.
  const groups = new Map<string, NonNullable<typeof activity>["items"]>();
  for (const item of activity?.items ?? []) {
    const key = selection.filter === "comments" ? item.feed.post.id : item.id;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return <AppShell auth={auth}>
    <main className="px-torch-8 torch-wide:px-torch-16">
      <div className="mx-auto grid max-w-[600px] grid-cols-1 items-start gap-torch-24 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-torch-24 torch-desktop:max-w-[1128px] torch-desktop:grid-cols-[225px_minmax(0,1fr)_280px]">
        <NetworkSidebar {...auth} isAuthenticated className="hidden min-w-0 flex-col gap-torch-12 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:flex" />
        <section aria-label="My Activity" className="min-w-0 space-y-torch-8">
          <h1 className="text-size-section-title font-extrabold tracking-[-0.3px] text-weldoo-ink">My Activity</h1>
          <nav aria-label="Activity filters" className="flex flex-wrap gap-torch-6 pb-torch-4">
            {ACTIVITY_FILTERS.map((filter) => <Link aria-current={filter === selection.filter ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] px-torch-12 text-xs torch-mobile:px-torch-10 font-semibold ${filter === selection.filter ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-[var(--torch-border)] bg-white text-weldoo-muted hover:border-weldoo-indigo hover:text-weldoo-indigo"}`} href={activityHref(filter)} key={filter}>{labels[filter]}</Link>)}
          </nav>
          {selection.invalid || failed ? <div className="rounded-2xl border border-weldoo-border-light bg-white p-torch-20" role="alert">
            <p className="text-sm text-weldoo-slate">{selection.invalid ? "Review your activity filter or page." : "Could not load your activity. Your selection has been kept."}</p>
            <a className="mt-torch-8 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={selection.invalid ? "/activity" : activityHref(selection.filter, selection.page)}>{selection.invalid ? "Reset activity filters" : "Try again"}</a>
          </div> : activity?.items.length ? <div className="space-y-torch-8">
            {[...groups].map(([key, items]) => {
              const item = items[0];
              const action = selection.filter === "comments" ? "commented on this" : "liked this";
              const actor = auth.displayName?.trim() || "Weldoo member";
              const context = selection.filter === "comments" || selection.filter === "reactions" ? <div className="flex min-w-0 items-center gap-torch-8 border-b border-weldoo-border-light px-torch-16 pb-torch-12 pt-torch-10" data-activity-context>
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-weldoo-indigo text-size-badge font-bold text-white"><PublicProfileImage className="h-full w-full object-cover" src={auth.avatarUrl} fallback={actor.slice(0,1).toUpperCase()}/></span>
                <p className="min-w-0 text-size-meta leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]">{auth.publicProfileHref?<Link className="font-bold text-weldoo-ink hover:text-weldoo-indigo" href={auth.publicProfileHref}>{actor}</Link>:<strong className="text-weldoo-ink">{actor}</strong>} {action}</p>
              </div> : null;
              const comments = items.filter(action=>action.comment).map(action=><div className="mx-torch-16 mb-torch-12 mt-torch-12 bg-[var(--torch-bg)] px-torch-14 py-torch-12 text-size-ui leading-torch-1-6 text-weldoo-ink" data-activity-comment key={action.id}><p className="mb-torch-4 text-size-caption font-bold text-weldoo-indigo">Your comment · <time dateTime={action.createdAt}>{formatPostDate(action.createdAt, action.feed.renderedAt)}</time></p><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{action.comment}</p></div>);
              return <FeedPostCard activityLayout activityHeader={context} activityComments={comments} key={key} item={item.feed} viewerAvatarUrl={auth.avatarUrl} viewerDisplayName={auth.displayName} viewerHeadline={auth.headline} viewerInitial={auth.displayName?.slice(0, 1).toUpperCase()} />;
            })}
          </div> : <div className="rounded-2xl border border-weldoo-border-light bg-white p-torch-20 text-sm text-weldoo-muted">{selection.page > 1 ? "No activity on this page. Try the previous page." : selection.filter === "posts" ? "No posts yet." : selection.filter === "comments" ? "No comments yet." : selection.filter === "reactions" ? "No reactions yet." : "No saved posts yet."}</div>}
          {!failed && !selection.invalid && activity ? <nav aria-label="Activity pages" className="flex flex-wrap items-center justify-between gap-torch-12 text-sm">
            {selection.page > 1 ? <Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={activityHref(selection.filter, selection.page - 1)}>Previous</Link> : <span />}
            <span className="text-xs text-weldoo-muted">Page {selection.page}</span>
            {activity.hasNextPage ? <Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={activityHref(selection.filter, selection.page + 1)}>Next</Link> : <span />}
          </nav> : null}
          {!failed && !selection.invalid && activity && selection.page > 1 && !activity.items.length ? <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={activityHref(selection.filter)}>Back to first page</Link> : null}
        </section>
        <aside aria-label="Explore Weldoo" className="hidden min-w-0 space-y-torch-12 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:block">
          <section className="rounded-xl border border-weldoo-border-light bg-white px-torch-16 py-torch-16 shadow-weldoo-sm"><h2 className="text-size-body font-bold text-weldoo-ink">Network</h2><p className="mb-torch-12 mt-torch-8 text-size-meta leading-torch-1-4 text-weldoo-muted">Find members and manage your connections.</p><Link className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-weldoo-border-light text-xs font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5" href="/network">Browse Network</Link></section>
          <section className="rounded-xl border border-weldoo-border-light bg-white px-torch-16 py-torch-16 shadow-weldoo-sm"><h2 className="text-size-body font-bold text-weldoo-ink">Events</h2><p className="mb-torch-12 mt-torch-8 text-size-meta leading-torch-1-4 text-weldoo-muted">Discover events from the welding community.</p><Link className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-weldoo-border-light text-xs font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5" href="/events">Browse Events</Link></section>
          {auth.publicProfileHref?<nav aria-label="Your profile activity" className="rounded-xl border border-weldoo-border-light bg-white p-torch-16 shadow-weldoo-sm"><h2 className="mb-torch-8 text-size-body font-bold text-weldoo-ink">Your profile</h2>{(["jobs","events","courses"] as const).map(tab=><Link className="flex min-h-11 items-center justify-between gap-torch-8 rounded-lg px-torch-8 text-size-meta font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5" href={profileTabHref(auth.publicProfileHref!,{tab,pages:{}})} key={tab}>{tab[0].toUpperCase()+tab.slice(1)}<span aria-hidden="true">›</span></Link>)}</nav>:null}
        </aside>
      </div>
    </main>
  </AppShell>;
}
