import { eventSpeakerPhotosEnabled } from "@/lib/events/speaker-photos";
import { eventPlatformEnabled } from "@/lib/events/platform";
import { eventLocationEnabled } from "@/lib/events/location";
import { eventAgendaDetailsEnabled, eventProgramEnabled } from "@/lib/events/program";
import { eventContentEnabled } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EventCreateForm } from "@/components/events/event-create-form";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { getOwnedOrganisation } from "@/lib/academy/course-management-access";
import { getAppShellIdentity } from "@/lib/auth/session";
import { eventCreateHref, eventReturnHref, eventsDiscoveryEnabled } from "@/lib/events/filters";
import { eventDetailNavigation } from "@/lib/events/profile-navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create event | Weldoo" };

export default async function CreateEventPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const auth = await getAppShellIdentity();
  if (!auth) redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(eventCreateHref(eventReturnHref(params?.returnTo)))}`);
  if (!auth.onboardingCompleted) redirect("/onboarding");
  if (auth.status !== "active" || (auth.profileType !== "training_provider" && auth.profileType !== "company") || !auth.profileId) redirect("/dashboard");
  const navigation = eventDetailNavigation(params?.returnTo, auth.publicProfileHref);
  let provider: Awaited<ReturnType<typeof getOwnedOrganisation>>;
  try { provider = await getOwnedOrganisation(await createSupabaseServerClient(), auth.profileId, auth.profileType); }
  catch {
    return <><main className="mx-auto max-w-3xl px-torch-16 py-torch-24"><section className="rounded-xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-xl font-bold text-weldoo-ink">Could not load event creation</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Please try again in a moment.</p><a className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={eventCreateHref(navigation.href)}>Try again</a></section></main></>;
  }
  if (!provider) return <><main className="mx-auto max-w-3xl px-torch-16 py-torch-24"><section className="rounded-xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-xl font-bold text-weldoo-ink">Complete your organisation profile first</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Your organisation’s profile identifies the organizer of your events.</p><Link className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={auth.profileType === "company" ? "/company/edit" : "/training-provider/edit"}>Complete organisation profile</Link></section></main></>;

  return <>
    <main className="px-torch-16 torch-wide:px-torch-20">
      <div className="mx-auto grid max-w-[680px] grid-cols-1 items-start gap-torch-24 pb-24 pt-torch-24 torch-desktop:max-w-[1128px] torch-desktop:grid-cols-[225px_minmax(0,1fr)]">
        <div className="hidden min-w-0 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:block [&>aside]:flex">
          <NetworkSidebar avatarUrl={auth.avatarUrl} displayName={auth.displayName} email={auth.email} headline={auth.headline} isAuthenticated location={auth.location} onboardingCompleted={auth.onboardingCompleted} profileType={auth.profileType} publicProfileHref={auth.publicProfileHref}/>
        </div>
        <section className="min-w-0">
          <h1 className="mb-torch-24 text-torch-title torch-mobile:mb-torch-8 text-weldoo-ink">Create event</h1>
          <div className="max-w-[680px]">
            <EventCreateForm platformEnabled={eventPlatformEnabled()} locationEnabled={eventLocationEnabled()} speakerPhotosEnabled={eventSpeakerPhotosEnabled()} agendaDetailsEnabled={eventAgendaDetailsEnabled()} programEnabled={eventProgramEnabled()} contentEnabled={eventContentEnabled()} coversEnabled={eventCoversEnabled()} key={auth.profileId} metadataEnabled={eventsDiscoveryEnabled()} provider={provider} returnHref={navigation.href} returnLabel={navigation.label} viewerId={auth.profileId}/>
          </div>
        </section>
      </div>
    </main>
  </>;
}
