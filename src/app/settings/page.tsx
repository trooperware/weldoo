import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { DeleteTestAccountCard } from "@/components/settings/delete-test-account-card";
import { ResetTestActivityCard } from "@/components/settings/reset-test-activity-card";
import { SettingsCard, SettingsComingSoon, SettingsIcon, SettingsRow } from "@/components/settings/settings-layout";
import { hasLinkedInIdentity } from "@/lib/auth/linkedin-profile-import";
import { getAppShellAuth, getCurrentUser } from "@/lib/auth/session";
import { SETTINGS_TABS, parseSettingsSelection, settingsHref } from "@/lib/settings/navigation";
import { profileTabHref } from "@/lib/profile/tabs";
import { testAccountToolsEnabled } from "@/lib/settings/test-tools";

export const metadata: Metadata = { title: "Settings | Weldoo", robots: { index: false, follow: false } };
type SettingsPageProps = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const linkClass = "torch-button torch-button-secondary torch-button-md";

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const selection = parseSettingsSelection(await searchParams ?? {});
  const returnHref = settingsHref(selection.tab);
  let auth: Awaited<ReturnType<typeof getAppShellAuth>>;
  let user: Awaited<ReturnType<typeof getCurrentUser>>;
  try { [auth, user] = await Promise.all([getAppShellAuth(), getCurrentUser()]); }
  catch {
    return <AppShell><main className="mx-auto max-w-[900px] px-torch-16 py-torch-32"><h1 className="text-lg font-bold text-weldoo-ink">Settings could not load</h1><p className="mt-torch-12 text-sm text-weldoo-muted" role="alert">Please try again in a moment.</p><a className={linkClass+" mt-torch-16"} href={returnHref}>Try again</a></main></AppShell>;
  }
  if (!user || !auth || user.id !== auth.profileId || auth.status !== "active") {
    redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(returnHref)}`);
  }
  if (!auth.onboardingCompleted) redirect("/onboarding");
  const editHref = auth.profileType === "company" ? "/company/edit" : auth.profileType === "training_provider" ? "/training-provider/edit" : "/profile/edit";
  const profileHref = auth.publicProfileHref;
  const roleLabel = auth.profileType === "company" ? "Company" : auth.profileType === "training_provider" ? "School" : auth.profileType === "admin" ? "Administrator" : "Professional";
  const linkedInConnected = hasLinkedInIdentity(user);

  return <AppShell auth={auth}>
    <main className="mx-auto max-w-[900px] px-torch-16 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-torch-24">
      <h1 className="sr-only">Settings</h1>
      <Link aria-label="Back to Home" className="mb-torch-20 inline-flex min-h-11 items-center gap-torch-8 text-size-body-long font-medium text-weldoo-muted hover:text-weldoo-indigo" href="/"><svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>Back</Link>
      <div className="grid items-start gap-torch-24 torch-wide:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="min-w-0 rounded-torch-lg border border-weldoo-border-light bg-white py-torch-8 shadow-weldoo-sm torch-wide:sticky torch-wide:top-[calc(var(--layout-shell-header-height)+16px)]">
          {SETTINGS_TABS.map(tab => <Link aria-current={selection.tab === tab.value ? "page" : undefined} className={`mx-torch-4 flex torch-mobile:min-h-11 items-center gap-torch-10 rounded-torch-sm px-torch-16 py-torch-10 text-[13.2px] leading-torch-1-2 transition focus-visible:outline-2 focus-visible:outline-weldoo-indigo ${selection.tab === tab.value ? "bg-weldoo-indigo/[0.08] font-semibold text-weldoo-indigo" : "font-medium text-weldoo-ink hover:bg-weldoo-bg hover:text-weldoo-indigo"}`} href={settingsHref(tab.value)} key={tab.value} prefetch={false}><SettingsIcon tab={tab.value}/>{tab.label}</Link>)}
        </nav>
        <div aria-label={`${SETTINGS_TABS.find(tab=>tab.value===selection.tab)!.label} settings`} className="min-w-0 space-y-torch-16" id="settings-content" role="region">
          {selection.invalid ? <div role="status" className="rounded-xl border border-weldoo-border-light bg-white p-torch-16 text-sm text-weldoo-slate">This settings section is unavailable. Account settings are shown. <Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href="/settings">Reset selection</Link></div> : null}
          {selection.tab === "account" ? <>
            {selection.activityWasReset ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-torch-16 py-torch-12 text-sm text-emerald-800">Test activity has been reset. Your account and profile were preserved.</p> : null}
            <SettingsCard title="Account information" description="Review your account identity and manage your Weldoo profile.">
              <SettingsRow label="Name"><span>{auth.displayName}</span></SettingsRow>
              <SettingsRow label="Email address"><span>{user.email || "Email not available"}</span></SettingsRow>
              <SettingsRow label="Account type"><span>{roleLabel}</span></SettingsRow>
              <SettingsRow label="Public profile" description="Review how other members see you."><Link className={linkClass} href={profileHref ?? "/dashboard"}>View profile</Link></SettingsRow>
              <SettingsRow label="Edit profile" description="Update your visible Weldoo profile information."><Link className={linkClass} href={editHref}>Edit profile</Link></SettingsRow>
              <SettingsRow label="LinkedIn profile import" description={linkedInConnected ? "Review and selectively import data returned by LinkedIn." : "Connect LinkedIn to review importable profile data."}><Link className={linkClass} href="/settings/linkedin-import">{linkedInConnected ? "Review import" : "Connect LinkedIn"}</Link></SettingsRow>
            </SettingsCard>
            <SettingsCard title="Your activity" description="Review your posts, opportunities and saved items.">
              <SettingsRow label="My Activity"><Link className={linkClass} href="/activity">Open activity</Link></SettingsRow>
              <SettingsRow label="Jobs" description="Review your saved jobs and the activity available for your account."><Link className={linkClass} href={profileHref ? profileTabHref(profileHref,{tab:"jobs",pages:{}}) : "/saved/jobs"}>Open Jobs</Link></SettingsRow>
              {auth.profileType === "company" ? <>
                <SettingsRow label="Company jobs"><Link className={linkClass} href="/company/jobs">Manage offers</Link></SettingsRow>
                <SettingsRow label="Job applications"><Link className={linkClass} href="/company/applications">Review candidates</Link></SettingsRow>
              </> : null}
            </SettingsCard>
            {testAccountToolsEnabled() ? <SettingsCard title="Test account tools" description="These tools change or remove data associated with your current test account."><ResetTestActivityCard/><DeleteTestAccountCard/></SettingsCard> : null}
          </> : null}
          {selection.tab === "notifications" ? <>
            <SettingsComingSoon title="In-app notifications" description="Notification preferences will be available in a later update. Use the bell in the header to view your notifications." items={["Likes and comments on your posts", "Connection requests and accepted connections", "Messages, event reminders and course updates"]}/>
            <SettingsComingSoon title="Email notifications" description="Email preferences will be available soon." items={["Activity summaries", "Job matches and course updates", "Product news"]}/>
          </> : null}
          {selection.tab === "privacy" ? <>
            <SettingsComingSoon title="Profile visibility" description="Privacy preferences will be available in a later update." items={["Profile and connection-list visibility", "Activity and profile-view preferences"]}/>
            <SettingsComingSoon title="Contact & messaging" description="Messaging and connection preferences will be available soon." items={["Who can message you", "Who can send connection requests"]}/>
          </> : null}
          {selection.tab === "appearance" ? <>
            <SettingsComingSoon title="Language & region" description="Language and regional preferences will be available in a later update." items={["Language", "Date format and timezone"]}/>
            <SettingsComingSoon title="Display" description="Display preferences will be available soon." items={["Theme and display options"]}/>
          </> : null}
          {selection.tab === "subscription" ? <>
            <SettingsComingSoon title="Your plan" description="Subscription plans are not available yet." items={["Plan options will appear here when subscriptions are available."]}/>
            <SettingsComingSoon title="Billing" description="Billing tools will be available with subscriptions." items={["Payment methods and invoices will be managed here."]}/>
          </> : null}
        </div>
      </div>
    </main>
  </AppShell>;
}
