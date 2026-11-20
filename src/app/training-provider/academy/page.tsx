import { eventSpeakerPhotosEnabled } from "@/lib/events/speaker-photos";
import {academyManagementSelection,academyManagementReturn,academyManagementHref} from "@/lib/academy/management-navigation";
import { academyDiscoveryEnabled } from "@/lib/academy/discovery";
import { eventPlatformEnabled } from "@/lib/events/platform";
import { eventLocationEnabled } from "@/lib/events/location";
import { eventAgendaDetailsEnabled, eventProgramEnabled } from "@/lib/events/program";
import { eventContentEnabled } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import { z } from "zod";
import { eventDetailNavigation } from "@/lib/events/profile-navigation";
import { eventCreateHref, eventsDiscoveryEnabled } from "@/lib/events/filters";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { TrainingProviderAcademyManager } from "@/components/academy/training-provider-academy-manager";
import { AppShell } from "@/components/app/app-shell";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";
import {
  getOwnedTrainingProviderForAcademy,
  getTrainingProviderAcademyPage,
  getOwnedAcademyItem,
} from "@/lib/academy/provider-management";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Manage Academy | Weldoo",
};

function managementUnavailable(appShellAuth: Awaited<ReturnType<typeof getAppShellAuth>>, retryHref: string) {
  return <AppShell auth={appShellAuth}><main className="mx-auto max-w-3xl px-torch-16 py-torch-40"><section className="rounded-2xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-xl font-bold text-weldoo-ink">Could not load your courses and events</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Please try again in a moment.</p><a className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={retryHref}>Try again</a></section></main></AppShell>;
}

export default async function TrainingProviderAcademyPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams ?? {};
  const selection=academyManagementSelection(params);
  const creationId=typeof params.request==="string"&&z.string().uuid().safeParse(params.request).success?params.request:null;
  const initialEvent = params?.new === "event";
  const initialItemId = typeof params?.item === "string" && z.string().uuid().safeParse(params.item).success ? params.item : null;
  const { profile } = await requireCompletedOnboarding();

  if (profile.status !== "active" || profile.profile_type !== "training_provider") {
    redirect("/dashboard");
  }

  const [appShellAuth, supabase] = await Promise.all([
    getAppShellAuth(),
    createSupabaseServerClient(),
  ]);
  const navigation = params?.returnTo !== undefined ? academyManagementReturn(params.returnTo, appShellAuth?.publicProfileHref) : null;
  const returnHref = navigation?.href ?? null;
  if (initialEvent && params?.item === undefined) redirect(eventCreateHref(eventDetailNavigation(params?.returnTo, appShellAuth?.publicProfileHref).href));
  const retryParams = new URLSearchParams();
  retryParams.set("scope",selection.scope);
  if(creationId)retryParams.set("request",creationId);
  if(selection.page>1)retryParams.set("page",String(selection.page));
  if(initialItemId) retryParams.set("item",initialItemId);
  else if(initialEvent) retryParams.set("new","event");
  if(returnHref) retryParams.set("returnTo",returnHref);
  const retryHref = `/training-provider/academy${retryParams.size?`?${retryParams}`:""}`;
  let provider: Awaited<ReturnType<typeof getOwnedTrainingProviderForAcademy>>;
  try { provider = await getOwnedTrainingProviderForAcademy(supabase, profile.id); }
  catch { return managementUnavailable(appShellAuth, retryHref); }

  if (!provider) {
    return (
      <AppShell auth={appShellAuth}>
        <main className="mx-auto max-w-3xl px-torch-16 py-torch-40">
          <section className="rounded-torch-lg border border-weldoo-border-light bg-white p-torch-24 shadow-weldoo-sm">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              Academy management
            </p>
            <h1 className="mt-torch-12 text-3xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
              Create your training provider profile first
            </h1>
            <p className="mt-torch-12 text-sm leading-torch-1-4 text-weldoo-muted">
              Weldoo needs a training provider profile before courses, webinars, or events can be created and published.
            </p>
            <Link
              className="mt-torch-20 inline-flex min-h-11 items-center justify-center rounded-full bg-weldoo-indigo px-torch-20 text-size-meta font-semibold text-white shadow-weldoo-md"
              href="/training-provider/edit"
            >
              Complete training provider profile
            </Link>
          </section>
        </main>
      </AppShell>
    );
  }

  let selectedItem:Awaited<ReturnType<typeof getOwnedAcademyItem>>=null;
  let listing:Awaited<ReturnType<typeof getTrainingProviderAcademyPage>>;
  let creationReceipt:Awaited<ReturnType<typeof getOwnedAcademyItem>>=null;
  try {
    if(!initialItemId&&creationId)creationReceipt=await getOwnedAcademyItem(supabase,provider.id,creationId);
    if(initialItemId)selectedItem=await getOwnedAcademyItem(supabase,provider.id,initialItemId);
    if(selectedItem&&params.scope===undefined&&selectedItem.type==="sector_event")selection.scope="events";
    listing=await getTrainingProviderAcademyPage(supabase,provider.id,selection);
  }catch{return managementUnavailable(appShellAuth,academyManagementHref(selection,initialItemId,returnHref,creationId));}
  if(creationReceipt)redirect(academyManagementHref(selection,creationReceipt.id,returnHref));
  const items=listing.items;

  if(params?.item !== undefined && (!initialItemId || !selectedItem)) return <AppShell auth={appShellAuth}><main className="mx-auto max-w-3xl px-torch-16 py-torch-40"><h1 className="text-xl font-bold">Item unavailable</h1><p className="mt-torch-12 text-sm text-weldoo-slate">This item is unavailable or does not belong to your centre.</p><Link className="mt-torch-16 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={academyManagementHref(selection,null,returnHref)}>View your courses and events</Link></main></AppShell>;

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto max-w-[1128px] px-torch-16 pb-20 pt-torch-24">
        {returnHref ? <Link className="mb-torch-16 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={returnHref}><span aria-hidden="true">‹</span> {navigation?.label}</Link> : null}
        <div className="mb-torch-20 flex flex-col gap-torch-12 torch-wide:flex-row torch-wide:items-end torch-wide:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              Training provider Academy
            </p>
            <h1 className="mt-torch-8 text-3xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
              Manage courses and events
            </h1>
            <p className="mt-torch-8 max-w-2xl text-sm leading-torch-1-4 text-weldoo-muted">
              Create courses and events under your centre’s identity. Published events appear in Events; courses appear in Academy. Archive or move them to draft to remove public access.
            </p>
          </div>
          <div className="flex flex-wrap gap-torch-8">
            <Link className="inline-flex min-h-11 items-center rounded-full border border-weldoo-border bg-white px-torch-16 text-xs font-semibold text-weldoo-slate" href="/events">View Events</Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href={returnHref?.startsWith("/academy")?returnHref:"/academy"}
            >
              View Academy
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href={returnHref?`/training-provider/academy/interests?returnTo=${encodeURIComponent(returnHref)}`:"/training-provider/academy/interests"}
            >
              Review interests
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href="/training-provider/edit"
            >
              Edit provider profile
            </Link>
          </div>
        </div>

        <nav aria-label="Manage Academy sections" className="mb-torch-16 flex flex-wrap gap-torch-8">{(["courses","events","all"] as const).map(scope=><Link key={scope} aria-current={selection.scope===scope?"page":undefined} className={`inline-flex min-h-11 items-center rounded-full border px-torch-16 text-sm font-semibold ${selection.scope===scope?"border-weldoo-indigo bg-weldoo-indigo/5 text-weldoo-indigo":"border-weldoo-border-light bg-white text-weldoo-slate"}`} href={academyManagementHref({page:1,scope},null,returnHref)}>{scope==="courses"?"Courses":scope==="events"?"Events":"All items"}</Link>)}</nav>
        <TrainingProviderAcademyManager creationId={creationId} selectedCourse={selectedItem} selection={selection} hasNext={listing.hasNext} courseMetadataEnabled={academyDiscoveryEnabled()} platformEnabled={eventPlatformEnabled()} locationEnabled={eventLocationEnabled()} speakerPhotosEnabled={eventSpeakerPhotosEnabled()} agendaDetailsEnabled={eventAgendaDetailsEnabled()} programEnabled={eventProgramEnabled()} contentEnabled={eventContentEnabled()} coversEnabled={eventCoversEnabled()} key={`${profile.id}:${initialItemId ?? "new"}:${selection.scope}:${selection.page}`} initialItemId={initialItemId} returnHref={returnHref} viewerId={profile.id} initialEvent={initialEvent} metadataEnabled={eventsDiscoveryEnabled()} items={items} provider={provider} />
      </main>
    </AppShell>
  );
}
