import {requestZone} from '@/lib/time/request-zone';
import Link from "next/link";
import { EventsCalendar } from "@/components/events/events-calendar";
import { EventsFilters } from "@/components/events/events-filters";
import { EventsFeed } from "@/components/events/events-feed";
import { EventsResults } from "@/components/events/events-results";
import { eventDiscoveryHref, type EventSelection } from "@/lib/events/filters";
import { getEventDiscovery } from "@/lib/events/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function EventsDiscoveryResults({selection,enabled,canManage=false}:{selection:EventSelection;enabled:boolean;canManage?:boolean}) {
  if(selection.invalid) return <section className="rounded-xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-lg font-bold text-weldoo-ink">Review your event filters</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Use valid dates, a From date before To, and valid filter selections.</p><Link prefetch={false} className="mt-torch-12 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href="/events">Clear filters</Link></section>;
  if(!enabled) {
    const f=selection.filters;
    if(f.country||f.city||f.language||f.from||f.to||selection.view==='calendar'||selection.page>1) return <section className="rounded-xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-lg font-bold text-weldoo-ink">These event filters are not available yet</h1><Link prefetch={false} className="mt-torch-12 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href="/events">View events</Link></section>;
    return <EventsResults selection={selection} canManage={canManage} filters={{query:f.query,location:f.location,topic:f.topic}}/>;
  }
  const zone=await requestZone();
  let result: Awaited<ReturnType<typeof getEventDiscovery>>;
  try { result=await getEventDiscovery(await createSupabaseServerClient(),selection,zone); }
  catch {return <section className="rounded-xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-lg font-bold text-weldoo-ink">Could not load events</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Please try again in a moment.</p><a className="mt-torch-12 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={eventDiscoveryHref(selection)}>Try again</a></section>;}
  return <div className="min-w-0 space-y-torch-20">
    <EventsFilters resultCount={result.totalCount} canManage={canManage} cities={result.cities} countries={result.countries} languages={result.languages} selection={selection}/>
    {selection.view==='calendar'?<EventsCalendar zone={zone} result={result} selection={selection}/>:<EventsFeed key={zone+eventDiscoveryHref(selection)} initialResult={result} selection={selection}/>}
  </div>;
}
