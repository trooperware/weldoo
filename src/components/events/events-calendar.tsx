import {localFields} from '@/lib/time/local';
import { CalendarSyncButton } from "@/components/events/calendar-sync-button";
import Link from "next/link";
import { eventDetailHref, eventDiscoveryHref, shiftMonth, type EventSelection } from "@/lib/events/filters";
import { getEventArtworkTheme } from "@/lib/events/presentation";
import type { EventDiscoveryResult } from "@/lib/events/queries";

export function EventsCalendar({selection,result,zone="UTC"}:{selection:EventSelection;result:EventDiscoveryResult;zone?:string}) {
  const start = new Date(`${selection.month}-01T00:00:00Z`);
  const year=start.getUTCFullYear(),month=start.getUTCMonth();
  const count=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const offset=(start.getUTCDay()+6)%7;
  const label=new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(start);
  const days=new Map(result.days.map(day=>[day.day,day]));
  const today=localFields(new Date().toISOString(),zone).date;
  return <section aria-label="Events calendar" className="min-w-0 space-y-torch-16">
    <div className="calendar-month-bar flex flex-wrap items-center justify-center gap-x-torch-16 gap-y-torch-8">
      <nav aria-label="Calendar month" className="flex flex-1 items-center justify-center gap-torch-12">
        {selection.month>'1900-01'?<Link aria-label="Previous month" className="torch-icon-button focus-visible:outline-2 focus-visible:outline-weldoo-indigo" href={eventDiscoveryHref({...selection,month:shiftMonth(selection.month,-1),page:1})} prefetch={false}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg></Link>:null}
        <h2 className="whitespace-nowrap text-base font-bold text-weldoo-ink">{label}</h2>
        {selection.month<'2100-12'?<Link aria-label="Next month" className="torch-icon-button focus-visible:outline-2 focus-visible:outline-weldoo-indigo" href={eventDiscoveryHref({...selection,month:shiftMonth(selection.month,1),page:1})} prefetch={false}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg></Link>:null}
      </nav>
      <CalendarSyncButton/>
    </div>
    <div>

      <div className="mb-torch-4 grid grid-cols-7 gap-torch-4" aria-hidden="true">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><span className="py-torch-8 text-center text-xs font-semibold text-weldoo-muted" key={day}>{day}</span>)}</div>
      <ol aria-label={label} className="grid grid-cols-7 gap-torch-4">
        {Array.from({length:offset},(_,i)=><li aria-hidden="true" className="min-h-[100px] rounded-lg border border-weldoo-border-light bg-weldoo-bg-strong/40" key={`blank-${i}`}/>)}
        {Array.from({length:count},(_,i)=>{const day=`${selection.month}-${String(i+1).padStart(2,'0')}`,data=days.get(day);return <li aria-label={day} className={"min-w-0 min-h-[100px] rounded-lg border p-torch-4 torch-wide:p-torch-6 "+(day===today?"border-weldoo-indigo bg-[var(--torch-bg)]":"border-weldoo-border-light bg-white")} key={day}>
          <p className={"p-torch-4 text-xs font-bold torch-wide:mb-torch-4 torch-wide:p-0 torch-wide:text-size-ui torch-wide:font-semibold torch-wide:leading-normal "+(day===today?"text-weldoo-indigo":"text-weldoo-ink")}>{i+1}</p>
          {data?.events.map(event => (
            <Link
              className="calendar-event-pill"
              href={eventDetailHref(event.id, eventDiscoveryHref(selection))}
              key={event.id}
              prefetch={false}
              style={{ backgroundColor: getEventArtworkTheme(event.id).badge }}
              title={event.title}
            >
              {event.title}
            </Link>
          ))}
          {data && data.count > data.events.length && (
            <Link
              aria-label={`+${data.count - data.events.length} more, show all ${data.count} events on ${day}`}
              className="flex min-h-11 w-full items-center rounded px-torch-2 text-size-badge font-semibold text-weldoo-indigo underline underline-offset-2 hover:bg-weldoo-bg-strong focus-visible:outline-2 focus-visible:outline-weldoo-indigo"
              href={eventDiscoveryHref({
                ...selection,
                view: "grid",
                page: 1,
                filters: { ...selection.filters, from: day, to: day, startsOn: day },
              })}
              prefetch={false}
            >
              +{data.count - data.events.length} more
            </Link>
          )}
        </li>})}
      </ol>
    </div>
  </section>;
}
