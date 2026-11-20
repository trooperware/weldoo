import { eventDiscoveryHref, type EventSelection } from "@/lib/events/filters";
import { EventsLegacyListing } from "@/components/events/events-legacy-listing";
import { getEventsHref, getEventsListing, type EventFilters } from "@/lib/academy/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function EventsResults({ filters, canManage = false,selection }: { filters: EventFilters; canManage?:boolean;selection?:EventSelection }) {
  let listing: Awaited<ReturnType<typeof getEventsListing>>;
  try {
    const supabase = await createSupabaseServerClient();
    listing = await getEventsListing(supabase, { ...filters, mode: undefined });
  } catch {
    return (
      <section aria-labelledby="events-error" className="min-w-0 rounded-2xl border border-weldoo-border-light bg-white p-torch-24 shadow-weldoo-sm">
        <h1 className="text-lg font-bold text-weldoo-ink" id="events-error">Could not load events</h1>
        <p className="mt-torch-8 text-sm text-weldoo-slate">Please try again in a moment.</p>
        <a className="mt-torch-16 inline-flex min-h-11 items-center rounded-full border border-weldoo-border px-torch-20 text-sm font-semibold text-weldoo-indigo" href={selection ? eventDiscoveryHref(selection) : getEventsHref(filters)}>Try again</a>
      </section>
    );
  }
  return <EventsLegacyListing selection={selection} canManage={canManage} initialMode={filters.mode ?? "all"} items={listing.items} />;
}
