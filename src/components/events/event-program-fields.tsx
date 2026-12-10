"use client";

import { EventSpeakerPhotoField } from "@/components/events/event-speaker-photo-field";
import { useRef, useState } from "react";
import { agendaDayTimes, EVENT_AGENDA_DAY_LIMIT, EVENT_SPEAKER_LIMIT, speakerInitials, type AgendaSlot, type EventAgendaDay, type EventSpeaker } from "@/lib/events/program";

const field = "torch-field min-w-0";
const remove = "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-xl text-weldoo-muted hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo";
const add = "flex min-h-11 w-full items-center justify-center rounded-lg border-[1.5px] border-dashed border-[var(--torch-border-focus)] px-torch-12 py-torch-8 text-size-meta font-semibold text-weldoo-muted hover:border-weldoo-indigo hover:bg-[var(--torch-bg)] hover:text-weldoo-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo disabled:cursor-not-allowed disabled:opacity-50";
const legend = "mb-torch-12 torch-field-label";

function AgendaTimeSlots({day, number, multiple, enabled, change}:{
  day:EventAgendaDay; number:number; multiple:boolean; enabled:boolean; change:(patch:Partial<EventAgendaDay>)=>void;
}){
  const first = {...agendaDayTimes(day),description:day.description??""};
  const slots = day.slots ?? [first];
  const focusNew = useRef(false);
  function update(next:AgendaSlot[]){
    const head=next[0];
    const range=[head.startTime,head.endTime].filter(Boolean).join(" – ");
    change({...head,timeRange:range || (!first.startTime && !first.endTime && !agendaDayTimes({...day,startTime:undefined,endTime:undefined}).startTime ? day.timeRange : ""),slots:multiple || day.slots ? next : undefined});
  }
  return <>{slots.map((slot,i)=>{
    const label="Day "+number+(i?" slot "+(i+1):"");
    const edit=(patch:Partial<AgendaSlot>)=>update(slots.map((item,j)=>j===i?{...item,...patch}:item));
    return <div key={i} className="flex flex-wrap items-center gap-torch-8 border-t border-weldoo-border-light px-torch-12 py-torch-8">
      <input aria-label={label+" start time"} ref={el=>{if(el && focusNew.current && i===slots.length-1){el.focus();focusNew.current=false;}}} className={field+" w-24"} type="time" disabled={!enabled} value={slot.startTime} onChange={e=>edit({startTime:e.target.value})}/>
      <span aria-hidden="true">→</span>
      <input aria-label={label+" end time"} className={field+" w-24"} type="time" disabled={!enabled} value={slot.endTime} onChange={e=>edit({endTime:e.target.value})}/>
      <input aria-label={label+" session description"} className={field+" basis-36 flex-1"} disabled={!enabled} maxLength={2000} placeholder="Session description (optional)" value={slot.description??""} onChange={e=>edit({description:e.target.value})}/>
      {multiple&&enabled&&<div className="flex">
        <button type="button" className={remove+" disabled:opacity-40"} aria-label={"Remove "+label+" time slot"} disabled={slots.length===1} onClick={()=>update(slots.filter((_,j)=>j!==i))}>×</button>
        <button type="button" className={remove+" text-weldoo-indigo"} aria-label={"Add time slot to day "+number} onClick={()=>{focusNew.current=true;update([...slots,{startTime:"09:00",endTime:"17:00",description:""}]);}}>+</button>
      </div>}
    </div>;
  })}</>;
}

export function EventAgendaDaysField({ initialDays = [], onChange, error, detailsEnabled=false, multipleSlots=false }: { initialDays?: EventAgendaDay[]; onChange?: (value: string) => void; error?: string; detailsEnabled?:boolean; multipleSlots?:boolean }) {
  const nextKey = useRef(initialDays.length), focusKey=useRef<number|null>(null);
  const [rows, setRows] = useState(() => initialDays.map((value, key) => ({ key, value })));
  function update(next: typeof rows) { setRows(next); onChange?.(JSON.stringify(next.map(row => row.value))); }
  function edit(key: number, patch: Partial<EventAgendaDay>) { update(rows.map(row => row.key === key ? { ...row, value: { ...row.value, ...patch } } : row)); }
  return <fieldset className="min-w-0" id="event-agendaDays" tabIndex={-1} aria-describedby={`event-days-hint${error ? " event-days-error" : ""}`}>
    <legend className={legend}>Agenda <span className="font-normal">(optional)</span></legend>
    <input name="agendaDays" type="hidden" value={JSON.stringify(rows.map(row => row.value))}/>
    <ol className="mb-torch-8 space-y-torch-8" aria-label="Agenda days">{rows.map((row, index) => <li className="min-w-0 overflow-hidden rounded-lg border-[1.5px] border-[var(--torch-border)]" key={row.key}>
      <div className="flex min-w-0 items-center gap-torch-8 bg-[var(--torch-bg)] px-torch-12 py-torch-4"><span aria-hidden="true" className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-weldoo-indigo text-size-badge font-bold text-white">{index + 1}</span><input aria-label={`Day ${index + 1} title`} aria-required="true" className={`${field} flex-1 border-transparent bg-transparent font-semibold`} maxLength={180} onChange={event => edit(row.key, { title: event.target.value })} placeholder={`Day title · e.g. Day ${index + 1} – Keynotes`} ref={input=>{if(input&&focusKey.current===row.key){input.focus();focusKey.current=null;}}} value={row.value.title}/><button aria-label={`Remove day ${index + 1}`} className={remove} onClick={() => update(rows.filter(item => item.key !== row.key))} type="button">×</button></div>
      <AgendaTimeSlots day={row.value} number={index+1} enabled={detailsEnabled} multiple={multipleSlots} change={patch=>edit(row.key,patch)}/>
      {row.value.timeRange && !agendaDayTimes(row.value).startTime && !agendaDayTimes(row.value).endTime ? <p className="px-torch-12 pb-torch-8 text-xs text-weldoo-muted [overflow-wrap:anywhere]">{row.value.timeRange}</p> : null}
    </li>)}</ol>
    <button className={add} disabled={rows.length >= EVENT_AGENDA_DAY_LIMIT} onClick={() => {const key=nextKey.current++;focusKey.current=key;update([...rows,{key,value:detailsEnabled?{title:"",timeRange:"09:00 – 17:00",startTime:"09:00",endTime:"17:00",description:""}:{title:"",timeRange:""}}]);}} type="button">+ Add day</button>
    <p className="mt-torch-6 text-xs leading-torch-1-4 text-weldoo-muted" id="event-days-hint">{detailsEnabled ? "Up to 14 days. Times are local." : "Session start, end and description are not available yet."}</p>
    {error ? <p className="mt-torch-8 text-xs text-red-700" id="event-days-error" role="alert">{error}</p> : null}
  </fieldset>;
}

export function EventSpeakersField({ initialSpeakers = [], onChange, error, viewerId="", photosEnabled=false, onBlockedChange, photoUploadUrl }: { photoUploadUrl?:string;initialSpeakers?: EventSpeaker[]; onChange?: (value: string) => void; error?: string; viewerId?:string; photosEnabled?:boolean; onBlockedChange?:(value:boolean)=>void }) {
  const nextKey = useRef(initialSpeakers.length), focusKey=useRef<number|null>(null), blocked=useRef(new Set<number>());
  function block(key:number,value:boolean){if(value)blocked.current.add(key);else blocked.current.delete(key);onBlockedChange?.(blocked.current.size>0);}
  const [rows, setRows] = useState(() => initialSpeakers.map((value, key) => ({ key, value })));
  function update(next: typeof rows) { setRows(next); onChange?.(JSON.stringify(next.map(row => row.value))); }
  function edit(key: number, patch: Partial<EventSpeaker>) { update(rows.map(row => row.key === key ? { ...row, value: { ...row.value, ...patch } } : row)); }
  return <fieldset className="min-w-0" id="event-speakers" tabIndex={-1} aria-describedby={`event-speakers-hint${error ? " event-speakers-error" : ""}`}>
    <legend className={legend}>Speakers <span className="font-normal">(optional)</span></legend>
    <input name="speakers" type="hidden" value={JSON.stringify(rows.map(row => row.value))}/>
    <ul className="mb-torch-8 space-y-torch-8" aria-label="Event speakers">{rows.map((row, index) => <li className="flex min-w-0 items-center gap-torch-10 rounded-lg border-[1.5px] border-[var(--torch-border)] py-torch-10 pl-torch-12 pr-torch-4" key={row.key}>
      <EventSpeakerPhotoField uploadUrl={photoUploadUrl} path={row.value.photoPath} initials={speakerInitials(row.value.name)} index={index+1} viewerId={viewerId} disabled={!photosEnabled} onChange={photoPath=>edit(row.key,{photoPath})} onBlocked={value=>block(row.key,value)}/>
      <div className="flex min-w-0 flex-1 flex-col gap-torch-6"><input aria-label={`Speaker ${index + 1} full name`} aria-required="true" className={`${field} font-semibold`} maxLength={120} onChange={event => edit(row.key, { name: event.target.value })} placeholder="Full name" ref={input=>{if(input&&focusKey.current===row.key){input.focus();focusKey.current=null;}}} value={row.value.name}/><input aria-label={`Speaker ${index + 1} role and company`} className={field} maxLength={180} onChange={event => edit(row.key, { role: event.target.value })} placeholder="Role · Company" value={row.value.role}/></div>
      <button aria-label={`Remove speaker ${index + 1}`} className={remove} onClick={() => {block(row.key,false);update(rows.filter(item => item.key !== row.key));}} type="button">×</button>
    </li>)}</ul>
    <button className={add} disabled={rows.length >= EVENT_SPEAKER_LIMIT} onClick={() => {const key=nextKey.current++;focusKey.current=key;update([...rows, { key, value: { name: "", role: "" } }]);}} type="button">+ Add speaker</button>
    <p className="mt-torch-6 text-xs leading-torch-1-4 text-weldoo-muted" id="event-speakers-hint">Up to 24 speakers. Each speaker needs a name; role and company are optional.</p>
    {error ? <p className="mt-torch-8 text-xs text-red-700" id="event-speakers-error" role="alert">{error}</p> : null}
  </fieldset>;
}
