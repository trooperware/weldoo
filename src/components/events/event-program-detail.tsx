import { eventSpeakerPhotoHref } from "@/lib/events/speaker-photos";
import { agendaDayTimeRange, speakerInitials, type EventAgendaDay, type EventSpeaker } from "@/lib/events/program";

const heading = "mb-torch-14 text-size-section-title font-bold tracking-[-0.2px] text-weldoo-ink";
export function agendaSessions(day: EventAgendaDay) {
  const sessions=day.slots?.map((slot,index)=>({range:[slot.startTime,slot.endTime].filter(Boolean).join(" – ") || (index===0 ? day.timeRange : ""),description:slot.description}))
    ?? [{range:agendaDayTimeRange(day),description:day.description}];
  return sessions.map((session,index)=><div key={index}>
    {session.range && <p className="mt-torch-2 text-size-meta text-weldoo-muted">{session.range}</p>}
    {session.description && <p className="mt-torch-4 whitespace-pre-line text-size-meta text-weldoo-slate [overflow-wrap:anywhere]">{session.description}</p>}
  </div>);
}
export function EventAgendaSection({ days = [], legacyAgenda }: { days?: EventAgendaDay[]; legacyAgenda: string[] }) {
  return <section aria-labelledby="event-agenda"><h2 className={heading} id="event-agenda">Agenda</h2>
    {days.length ? <ol className="space-y-torch-8" aria-label="Agenda days">{days.map((day, index) => <li className="flex min-w-0 items-start gap-torch-12 rounded-torch-input bg-weldoo-bg px-torch-16 py-torch-12" key={index}><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-weldoo-indigo text-size-badge font-bold text-white">{index + 1}</span><div className="min-w-0"><p className="text-size-ui font-semibold leading-torch-1-4 text-weldoo-ink [overflow-wrap:anywhere]">{day.title}</p>{agendaSessions(day)}</div></li>)}</ol> : null}
    {days.length && legacyAgenda.length ? <h3 className="mb-torch-8 mt-torch-16 text-sm font-semibold text-weldoo-ink">Agenda notes</h3> : null}
    {legacyAgenda.length ? <ol className="space-y-torch-8" aria-label={days.length ? "Agenda notes" : "Agenda"}>{legacyAgenda.map((line, index) => <li className="flex min-w-0 items-center gap-torch-12 rounded-torch-input bg-weldoo-bg px-torch-16 py-torch-12 text-size-ui font-medium text-weldoo-ink" key={index}><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-weldoo-indigo text-size-badge font-bold text-white">{index + 1}</span><span className="min-w-0 [overflow-wrap:anywhere]">{line}</span></li>)}</ol> : !days.length ? <p className="text-size-meta text-weldoo-muted">No agenda listed yet.</p> : null}
  </section>;
}
export function EventSpeakersSection({ speakers = [] }: { speakers?: EventSpeaker[] }) {
  return <section aria-labelledby="event-speakers"><h2 className={heading} id="event-speakers">Speakers</h2>
    {speakers.length ? <ul className="space-y-torch-12" aria-label="Event speakers">{speakers.map((speaker, index) => <li className="flex min-w-0 items-center gap-torch-14 rounded-xl bg-weldoo-bg px-torch-16 py-torch-14" key={index}><span aria-hidden="true" className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-torch-gradient-indigo text-size-body-long font-bold text-white">{eventSpeakerPhotoHref(speaker.photoPath) ? (/* eslint-disable-next-line @next/next/no-img-element -- Private authenticated endpoint. */
<img alt="" src={eventSpeakerPhotoHref(speaker.photoPath)} className="h-full w-full rounded-full object-cover"/>) : speakerInitials(speaker.name)}</span><div className="min-w-0"><p className="text-size-body-long font-bold leading-torch-1-4 text-weldoo-ink [overflow-wrap:anywhere]">{speaker.name}</p>{speaker.role ? <p className="mt-torch-2 text-size-meta leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{speaker.role}</p> : null}</div></li>)}</ul> : <p className="text-size-meta text-weldoo-muted">No speakers listed yet.</p>}
  </section>;
}
