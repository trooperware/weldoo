"use client";
import { EventsListing } from "@/components/events/events-listing";
import { EventsFilters } from "@/components/events/events-filters";
import { isVirtualEvent } from "@/lib/events/presentation";
import { eventFilterValues,eventDiscoveryHref,parseEventSelection,type EventSelection } from "@/lib/events/filters";
import type { AcademyItem } from "@/lib/academy/queries";

// Keep reads compatible with the established schema while discovery is disabled.
export function EventsLegacyListing({items,initialMode="all",canManage=false,selection}:{items:AcademyItem[];initialMode?:"all"|"in_person"|"virtual";canManage?:boolean;selection?:EventSelection}){
 const current=selection??parseEventSelection({mode:initialMode==='all'?undefined:initialMode});
 const modes=eventFilterValues(current.filters.mode);
 const visible=items.filter(item=>!modes.length || modes.includes(isVirtualEvent(item)?'virtual':'in_person'));
 return <div className="min-w-0 space-y-torch-16"><EventsFilters resultCount={visible.length} canManage={canManage} selection={current} countries={[]} cities={[]} languages={[]} discoveryEnabled={false}/><EventsListing items={visible} returnHref={eventDiscoveryHref(current)}/></div>;
}
