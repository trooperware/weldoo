import {requestZone} from '@/lib/time/request-zone';
import {academyDetailHref} from "@/lib/academy/navigation";
import {academyManagementSelection,academyManagementReturn} from "@/lib/academy/management-navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";
import {
  getOwnedTrainingProviderForAcademy,
  getTrainingProviderCourseInterests,
} from "@/lib/academy/provider-management";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Academy interests | Weldoo",
};

function formatDate(value: string,timeZone:string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(new Date(value));
}

function profileHref(profile: { id: string; profile_type: string } | null) {
  if (!profile) return null;
  if (profile.profile_type === "professional") return `/professionals/${profile.id}`;
  return null;
}

export default async function TrainingProviderAcademyInterestsPage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}) {
  const zone=await requestZone();
  const params=await searchParams??{};
  const page=academyManagementSelection(params).page;
  const { profile } = await requireCompletedOnboarding();

  if (profile.status !== "active" || profile.profile_type !== "training_provider") {
    redirect("/dashboard");
  }

  const [appShellAuth, supabase] = await Promise.all([
    getAppShellAuth(),
    createSupabaseServerClient(),
  ]);
  const navigation=academyManagementReturn(params.returnTo,appShellAuth?.publicProfileHref);
  const context=navigation?.href;
  const interestsHref=(targetPage:number)=>{const p=new URLSearchParams();if(targetPage>1)p.set("page",String(targetPage));if(context)p.set("returnTo",context);return `/training-provider/academy/interests${p.size?`?${p}`:""}`;};
  let provider:Awaited<ReturnType<typeof getOwnedTrainingProviderForAcademy>>;
  let listing:Awaited<ReturnType<typeof getTrainingProviderCourseInterests>>;
  try {
    provider=await getOwnedTrainingProviderForAcademy(supabase,profile.id);
    if(!provider)redirect("/training-provider/edit");
    listing=await getTrainingProviderCourseInterests(supabase,provider.id,page);
  }catch(error){if(error instanceof Error&&error.message.includes("NEXT_REDIRECT"))throw error;return <AppShell auth={appShellAuth}><main className="mx-auto max-w-3xl px-torch-16 py-torch-40"><h1 className="text-xl font-bold text-weldoo-ink">Could not load interests</h1><p className="mt-torch-12 text-sm text-weldoo-slate">Please try again in a moment.</p><a className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={interestsHref(page)}>Try again</a></main></AppShell>;}
  const interests=listing.items;

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto max-w-[1128px] px-torch-16 pb-20 pt-torch-24">
        {context?<Link className="mb-torch-16 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={context}>{navigation?.label}</Link>:null}
        <div className="mb-torch-20 flex flex-col gap-torch-12 torch-wide:flex-row torch-wide:items-end torch-wide:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              Academy interests
            </p>
            <h1 className="mt-torch-8 text-3xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
              Interested users
            </h1>
            <p className="mt-torch-8 max-w-2xl text-sm leading-torch-1-4 text-weldoo-muted">
              Review interest in your courses, webinars and events. Interest does not confirm registration or reserve a place.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
            href={context?`/training-provider/academy?scope=courses&returnTo=${encodeURIComponent(context)}`:"/training-provider/academy"}
          >
            Manage Academy
          </Link>
        </div>

        <section className="overflow-hidden rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm">
          <div className="border-b border-weldoo-border-light px-torch-20 py-torch-16">
            <h2 className="text-size-body font-bold text-weldoo-ink">
              Page {page} · {interests.length} interests shown
            </h2>
            <p className="mt-torch-4 text-size-meta text-weldoo-muted">{provider.name}</p>
          </div>

          {interests.length ? (
            <div className="divide-y divide-weldoo-border-light">
              {interests.map((interest) => {
                const href = profileHref(interest.profile);
                return (
                  <article className="grid gap-torch-16 px-torch-20 py-torch-16 torch-wide:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" key={interest.id}>
                    <div>
                      <div className="flex items-center gap-torch-12">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-torch-gradient-indigo text-size-meta font-bold text-white">
                          {(interest.profile?.display_name ?? "U").slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          {href ? (
                            <Link className="truncate text-size-body-long font-bold text-weldoo-ink hover:text-weldoo-indigo" href={href}>
                              {interest.profile?.display_name ?? "Unknown user"}
                            </Link>
                          ) : (
                            <p className="truncate text-size-body-long font-bold text-weldoo-ink">
                              {interest.profile?.display_name ?? "Unknown user"}
                            </p>
                          )}
                          <p className="mt-torch-2 truncate text-size-caption text-weldoo-muted">
                            {interest.profile?.headline ?? interest.profile?.location ?? "Weldoo member"}
                          </p>
                        </div>
                      </div>
                      <p className="mt-torch-8 text-size-caption text-weldoo-muted">
                        Interest sent {formatDate(interest.created_at,zone)} ({zone})
                      </p>
                    </div>

                    <div>
                      <Link
                        className="[overflow-wrap:anywhere] text-size-ui font-bold text-weldoo-ink transition hover:text-weldoo-indigo"
                        href={interest.courseEvent ? interest.courseEvent.status === "published" ? interest.courseEvent.type==="sector_event"?`/events/${interest.courseEvent.id}`:academyDetailHref(interest.courseEvent.id,context,appShellAuth?.publicProfileHref) : `/training-provider/academy?item=${interest.courseEvent.id}${context?`&returnTo=${encodeURIComponent(context)}`:""}` : "/training-provider/academy"}
                      >
                        {interest.courseEvent?.title ?? "Academy item"}
                      </Link>
                      <p className="mt-torch-4 text-size-caption text-weldoo-muted">
                        {interest.courseEvent?.type.replaceAll("_", " ") ?? "Course/event"}
                      </p>
                      {interest.note ? (
                        <p className="mt-torch-12 whitespace-pre-line [overflow-wrap:anywhere] rounded-torch-md bg-weldoo-bg px-torch-12 py-torch-8 text-size-meta leading-torch-1-4 text-weldoo-ink">
                          {interest.note}
                        </p>
                      ) : (
                        <p className="mt-torch-12 text-size-meta text-weldoo-muted">No message provided.</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="px-torch-20 py-torch-48 text-center">
              <h2 className="text-size-lead font-bold text-weldoo-ink">{page>1?"No interests on this page":"No interest yet"}</h2>
              <p className="mx-auto mt-torch-8 max-w-md text-sm leading-torch-1-4 text-weldoo-muted">
                When users register interest in your published Academy items, they will appear here with their optional message.
              </p>
            </div>
          )}
        </section>
        <nav aria-label="Academy interest pages" className="mt-torch-16 flex flex-wrap items-center justify-center gap-torch-16 text-sm">{page>1?<Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={interestsHref(page-1)}>Previous</Link>:null}<span>Page {page}</span>{listing.hasNext?<Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={interestsHref(page+1)}>Next</Link>:null}{page>1&&!interests.length?<Link className="inline-flex min-h-11 items-center text-weldoo-indigo" href={interestsHref(1)}>Go to first page</Link>:null}</nav>
      </main>
    </AppShell>
  );
}
