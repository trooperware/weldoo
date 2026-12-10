"use client";

import {useViewerZone} from '@/components/app/viewer-zone';
import { eventEditValues,eventEditFormData,eventValuesToUtc } from "@/lib/events/edit-values";
import type { TrainingProviderCourseEvent } from "@/lib/academy/provider-management";
import { EVENT_FORM_COUNTRIES, EVENT_FORM_LANGUAGES } from "@/lib/events/form-options";

import { EventPlatformField } from "@/components/events/event-platform-field";

import { EventMapPreview } from "@/components/events/event-location-fields";
import { EventAgendaDaysField, EventSpeakersField } from "@/components/events/event-program-fields";
import { EventAudienceField, EventExpectationsField } from "@/components/events/event-content-fields";
import { EventCoverField } from "@/components/events/event-cover-field";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import { z } from "zod";

import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button, Input, Select, Textarea } from "@/components/ui";
import type { TrainingProviderForAcademy } from "@/lib/academy/provider-management";
import { eventCreateErrors, eventCreateSchema, type EventCreateField, type EventCreateFieldErrors, type EventCreateValues } from "@/lib/validators/event-create";

const labels: Record<EventCreateField, string> = { eventPlatform: "Platform", eventAddress: "Address", agendaDays: "Agenda", speakers: "Speakers", audienceRoles: "Who is this event for?", expectations: "What to expect", coverPath: "Cover image", mode: "Event format", title: "Event title", description: "About this event", topics: "Topics", weldingProcesses: "Welding processes", startDate: "Start date", endDate: "End date", startTime: "Start time", endTime: "End time", capacity: "Capacity", priceText: "Price", location: "Location", eventCountry: "Country", eventCity: "City", eventLanguage: "Language", onlineUrl: "Meeting URL", externalRegistrationUrl: "Registration URL", agenda: "Agenda", status: "Publication" };
const fieldStyle = "min-w-0";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo";
const receiptSchema = z.object({ status: z.literal("success"), courseEventId: z.string().uuid(), title: z.string(), publicationStatus: z.enum(["draft", "published", "closed", "archived"]), message: z.string() });
const errorResponseSchema = z.object({ message: z.string().optional(), errors: z.record(z.string(), z.string()).optional() });
type Receipt = z.infer<typeof receiptSchema>;
const initialValues = (): EventCreateValues => ({ eventPlatform: "", eventAddress: "", agendaDays: "[]", speakers: "[]", audienceRoles: "[]", expectations: "[]", coverPath: "", mode: "in_person", title: "", description: "", topics: "", weldingProcesses: "", startDate: "", startTime: "09:00", endDate: "", endTime: "17:00", capacity: "", priceText: "", location: "", eventCountry: "", eventCity: "", eventLanguage: "", onlineUrl: "", externalRegistrationUrl: "", agenda: "", status: "draft" });
const list = (value: string) => [...new Set(value.split(/[,\n]/).map(item => item.trim()).filter(Boolean))];

function FormatIcon({ virtual }: { virtual: boolean }) {
  return <svg aria-hidden="true" className="mx-auto mb-torch-8 h-6 w-6 text-weldoo-indigo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{virtual ? <><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></> : <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></>}</svg>;
}

function Tags({ name, value, custom, onCustom, onChange, error }: { name: "topics" | "weldingProcesses"; value: string; custom: string; onCustom: (value: string) => void; onChange: (value: string) => void; error?: string }) {
  const selected = list(value);
  function add() { onChange(list(`${value},${custom}`).join(", ")); onCustom(""); }
  return <fieldset className="min-w-0" aria-describedby={error ? "event-create-errors" : undefined}>
    <legend className="torch-field-label">{labels[name]} <span className="font-normal text-weldoo-muted">(optional)</span></legend>
    {selected.length ? <ul className="mb-torch-8 flex flex-wrap gap-torch-6">{selected.map(item => <li className="max-w-full" key={item}><button aria-label={`Remove ${name === "topics" ? "topic" : "process"}: ${item}`} className={`inline-flex min-h-11 max-w-full items-center gap-torch-8 rounded-full border border-[var(--torch-border)] bg-white px-torch-12 text-left text-size-meta font-medium text-weldoo-slate hover:border-weldoo-indigo ${focus}`} onClick={() => onChange(selected.filter(other => other !== item).join(", "))} type="button"><span className="min-w-0 [overflow-wrap:anywhere]">{item}</span><span aria-hidden="true">×</span></button></li>)}</ul> : null}
    <div className="flex min-w-0 items-start gap-torch-8">
      <div className="min-w-0 flex-1"><Input aria-describedby={error ? "event-create-errors" : `${name}-hint`} aria-label={`Add ${labels[name].toLowerCase()}`} className={`min-w-0 flex-1 ${fieldStyle}`} id={`event-${name}`} maxLength={100} onChange={event => onCustom(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder={name === "topics" ? "e.g. TIG Welding, EN ISO 9606-1" : "e.g. TIG, MIG/MAG"} value={custom} error={error}/></div>
      <button className={`inline-flex min-h-11 shrink-0 items-center rounded-lg border-[1.5px] border-dashed border-[var(--torch-border-focus)] px-torch-14 text-size-meta font-semibold text-weldoo-muted hover:border-weldoo-indigo hover:text-weldoo-indigo ${focus}`} onClick={add} type="button">+ Add</button>
    </div>
    <p className="mt-torch-6 text-xs text-weldoo-muted" id={`${name}-hint`}>Up to 24 items, 100 characters each. Commas separate items.</p>
  </fieldset>;
}

// The server preview has no submit handler or browser time zone yet.
const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

function EventCreateEditor({ viewerId, metadataEnabled, platformEnabled = false, locationEnabled = false, agendaDetailsEnabled=false, speakerPhotosEnabled=false, programEnabled = false, contentEnabled = false, coversEnabled = false, returnHref, editItem, onCancel, onSaved, onBusyChange }: { editItem?:TrainingProviderCourseEvent; onCancel?:()=>void; onSaved?:()=>void; onBusyChange?:(busy:boolean)=>void; provider: TrainingProviderForAcademy; viewerId: string; metadataEnabled: boolean; platformEnabled?: boolean; locationEnabled?: boolean; agendaDetailsEnabled?:boolean; speakerPhotosEnabled?:boolean; programEnabled?: boolean; contentEnabled?: boolean; coversEnabled?: boolean; returnHref: string; returnLabel: string }) {
  const ready = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  const zone=useViewerZone();
  const router = useRouter();
  const [values, setValues] = useState(() => editItem?eventEditValues(editItem,zone):initialValues());
  const [topicDraft, setTopicDraft] = useState("");
  const [notice, setNotice] = useState<{ message: string; errors?: EventCreateFieldErrors } | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [pending, setPending] = useState(false), [dirty, setDirty] = useState(false), [cancelOpen, setCancelOpen] = useState(false);
  const noticeRef = useRef<HTMLDivElement>(null), successRef = useRef<HTMLElement>(null);
  const [speakerBlocked,setSpeakerBlocked]=useState(false);
  const [coverUploading, setCoverUploading] = useState(false), [coverInvalid, setCoverInvalid] = useState(false);
  const actionsDisabled = !ready || pending || coverUploading || speakerBlocked;
  const inFlight = useRef(false), requestId = useRef<string | null>(null);
  const onCoverInvalid = useCallback((invalid:boolean) => {
    setCoverInvalid(invalid);
    if(!invalid)setNotice(previous=>previous?.message === "Retry the cover upload or choose to continue without the new cover." ? null : previous);
  }, []);
  useEffect(() => { if (notice) { const field=noticeRef.current?.closest("form")?.querySelector<HTMLElement>('[aria-invalid="true"]'); (field??noticeRef.current)?.focus({preventScroll:true});(field??noticeRef.current)?.scrollIntoView({block:"center"}); } }, [notice]);
  useEffect(() => { if (receipt) successRef.current?.focus(); }, [receipt]);
  useEffect(() => {
    if (!dirty || receipt) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, receipt]);

  function change(name: EventCreateField, value: string) { setValues(previous => ({ ...previous, [name]: value })); setDirty(true); }
  function bind(name: EventCreateField, label = labels[name]) {
    return { id: `event-${name}`, name, label, "aria-label": label, value: values[name], className: fieldStyle, error: notice?.errors?.[name], "aria-describedby": notice?.errors?.[name] ? "event-create-errors" : undefined, onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => change(name, event.target.value), onInput: (event: FormEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => change(name, event.currentTarget.value) };
  }
  useEffect(()=>{onBusyChange?.(pending||coverUploading||speakerBlocked);},[pending,coverUploading,speakerBlocked,onBusyChange]);
  useEffect(()=>{if(editItem)document.getElementById("event-title")?.focus();},[editItem]);
  function cancel() { if(onCancel){onCancel();return;} if (dirty) setCancelOpen(true); else router.push(returnHref); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || receipt || actionsDisabled) return;
    if (coverInvalid) { setNotice({ message: "Retry the cover upload or choose to continue without the new cover." }); return; }
    const button = (event.nativeEvent as SubmitEvent).submitter;
    const status = button instanceof HTMLButtonElement && button.value === "published" ? "published" : "draft";
    const input: EventCreateValues = { ...values, eventPlatform: platformEnabled && values.mode === "virtual" ? values.eventPlatform : "", status, topics: list(`${values.topics},${topicDraft}`).join(", "), weldingProcesses: values.weldingProcesses, onlineUrl: values.mode === "virtual" ? values.onlineUrl : "", externalRegistrationUrl: values.mode === "in_person" ? values.externalRegistrationUrl : "", location: values.mode === "virtual" ? "Online" : values.location, eventAddress: values.mode === "in_person" ? values.eventAddress : "", eventCountry: values.mode === "in_person" ? values.eventCountry : "", eventCity: values.mode === "in_person" ? values.eventCity : "" };
    let utc:EventCreateValues;
    try{utc=eventValuesToUtc(input,zone,editItem);}catch(e){setNotice({message:e instanceof Error?e.message:"Review the schedule."});return;}
    const parsed = eventCreateSchema.safeParse(utc);
    if (!parsed.success) { setNotice({ message: "Review the highlighted fields.", errors: eventCreateErrors(parsed.error) }); return; }
    inFlight.current = true; setPending(true); setNotice(null);
    try {
      requestId.current ??= crypto.randomUUID();
      const body = editItem?eventEditFormData(utc,editItem):new FormData();
      if(!editItem)for (const [key, value] of Object.entries(utc)) body.set(key, value);
      const response = await fetch(editItem?"/api/training-provider/academy":"/api/events", { method: "POST", body, headers: { "X-Weldoo-Viewer": viewerId, "X-Weldoo-Event-Request": requestId.current } });
      const payload: unknown = await response.json().catch(() => null);
      if(editItem&&response.ok&&z.object({status:z.literal("success"),courseEventId:z.literal(editItem.id)}).safeParse(payload).success){setDirty(false);onSaved?.();router.refresh();return;}
      const saved = receiptSchema.safeParse(payload);
      if (!response.ok || !saved.success) {
        const failure = errorResponseSchema.safeParse(payload);
        setNotice({ message: failure.success ? failure.data.message ?? "Could not confirm the save. Please retry." : "Could not confirm the save. Please retry.", errors: failure.success ? failure.data.errors : undefined }); return;
      }
      setReceipt(saved.data); setDirty(false); router.push(returnHref);
    } catch { setNotice({ message: "Could not confirm the save. Check your connection and retry; the same request will not create another event." }); }
    finally { inFlight.current = false; setPending(false); }
  }


  if (receipt) return <section className="rounded-xl border border-weldoo-border-light bg-white p-torch-24 shadow-weldoo-sm focus:outline-none" ref={successRef} tabIndex={-1}>
    <p className="text-xs font-bold uppercase tracking-wide text-weldoo-indigo">{receipt.publicationStatus === "published" ? "Published" : receipt.publicationStatus === "draft" ? "Draft saved" : "Event saved"}</p>
    <h2 className="mt-torch-12 text-xl font-bold text-weldoo-ink [overflow-wrap:anywhere]">{receipt.title}</h2>
    <p className="mt-torch-8 text-sm leading-torch-1-4 text-weldoo-slate" role="status">{receipt.message}</p>

  </section>;

  return <>
    <form data-dirty={dirty ? "true" : undefined} aria-label={editItem?"Edit event":"Create event"} aria-busy={!ready || pending} noValidate onSubmit={submit}>
      {notice ? <div className="torch-error-summary mb-torch-20" id="event-create-errors" ref={noticeRef} role="alert" tabIndex={-1}>
        <p className="font-semibold">{notice.message}</p>
        {notice.errors ? <ul className="mt-torch-8 list-inside list-disc space-y-torch-4">{Object.entries(notice.errors).map(([key, message]) => <li key={key}><a className="underline" href={`#event-${key}`}>{labels[key as EventCreateField] ?? key}: {message}</a></li>)}</ul> : null}
      </div> : null}
      <fieldset className="min-w-0 space-y-torch-16 rounded-torch-md border border-weldoo-border-light bg-white p-torch-20 torch-wide:p-torch-24" disabled={!ready || pending || coverUploading}>
        <legend className="sr-only">Event details</legend>
        <fieldset><legend className="sr-only">Event format</legend><div className="grid grid-cols-2 gap-torch-12">
          {(["in_person", "virtual"] as const).map(mode => <label className={`relative min-w-0 cursor-pointer rounded-torch-cta border-2 px-torch-12 py-torch-20 text-center transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-weldoo-indigo ${values.mode === mode ? "border-weldoo-indigo bg-[var(--torch-bg2)]" : "border-weldoo-border-light bg-white hover:border-weldoo-indigo"}`} key={mode}>
            <input className="peer sr-only" name="mode" type="radio" value={mode} checked={values.mode === mode} onChange={() => change("mode", mode)}/><FormatIcon virtual={mode === "virtual"}/><strong className="text-size-ui font-bold text-weldoo-ink">{mode === "virtual" ? "Virtual" : "In person"}</strong>
          </label>)}
        </div></fieldset>

        <EventAudienceField initialRoles={editItem?.audience_roles} disabled={!contentEnabled} onChange={value => change("audienceRoles", value)} error={notice?.errors?.audienceRoles}/>
        <div title={coversEnabled?undefined:"Event covers are not available yet."}><EventCoverField viewerId={viewerId} value={values.coverPath} onChange={path => change("coverPath", path)} onUploadingChange={setCoverUploading} onInvalidChange={onCoverInvalid} disabled={pending||!coversEnabled}/></div>
        <Input {...bind("title", "Event title *")} maxLength={180} minLength={3} placeholder="e.g. Advanced Welding Techniques Workshop" required/>
        <Textarea {...bind("description", "About this event *")} maxLength={10000} minLength={20} placeholder="What will attendees learn or experience?" required rows={4}/>
        <EventExpectationsField initialPoints={editItem?.expectations} disabled={!contentEnabled} onChange={value => change("expectations", value)} error={notice?.errors?.expectations}/>
        <Tags name="topics" value={values.topics} custom={topicDraft} onCustom={value => { setTopicDraft(value); setDirty(true); }} onChange={value => change("topics", value)} error={notice?.errors?.topics}/>

        <div className="grid min-w-0 grid-cols-2 gap-torch-12">
          <Input {...bind("startDate", "Start date *")} min="1900-01-01" max="2100-12-31" type="date"/>
          <Input {...bind("endDate", "End date")} min="1900-01-01" max="2100-12-31" type="date"/>
          <Input {...bind("startTime", "Start time")} type="time"/>
          <Input {...bind("endTime", "End time")} type="time"/>
        </div>
        <p className="text-xs leading-torch-1-4 text-weldoo-muted">Times are shown in {zone}.</p>
        <div className="grid min-w-0 grid-cols-2 gap-torch-12"><Input {...bind("capacity")} min={1} max={2147483647} type="number" placeholder="e.g. 50"/><Input {...bind("priceText")} maxLength={80} placeholder="Free / €80"/></div>
        <Select {...bind("eventLanguage")} disabled={!metadataEnabled} title={metadataEnabled ? undefined : "Event languages are not available yet."}><option value="">Select…</option>{EVENT_FORM_LANGUAGES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}<option disabled title="Other languages are not available yet." value="other">Other</option></Select>
        {values.mode === "in_person" ? <>
          <Input {...bind("location")} maxLength={180} placeholder="e.g. Welding Institute Barcelona, Room 3A"/>
          <Input {...bind("eventAddress")} disabled={!locationEnabled} title={locationEnabled ? undefined : "Event addresses are not available yet."} maxLength={240} placeholder="Street and number"/>
          <div className="grid min-w-0 grid-cols-2 gap-torch-12"><Input {...bind("eventCity")} disabled={!metadataEnabled} maxLength={120} placeholder="e.g. Barcelona"/><Select {...bind("eventCountry")} disabled={!metadataEnabled}><option value="">Select country…</option>{EVENT_FORM_COUNTRIES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></div>
          {locationEnabled ? <EventMapPreview address={values.eventAddress} city={metadataEnabled ? values.eventCity : ""} country={metadataEnabled ? values.eventCountry : ""}/> : null}
        </> : <div className="space-y-torch-16">{platformEnabled ? <EventPlatformField value={values.eventPlatform} onChange={value => change("eventPlatform", value)} virtual error={notice?.errors?.eventPlatform}/> : null}<div><Input {...bind("onlineUrl", "Meeting URL")} maxLength={500} placeholder="https://…" type="url"/><p className="mt-torch-6 text-xs text-weldoo-muted">Required to publish a virtual event.</p></div></div>}
        {values.mode === "in_person" ? <Input {...bind("externalRegistrationUrl", "Registration URL")} maxLength={500} placeholder="https://your-registration-page.com" type="url"/> : null}
        {programEnabled ? <><EventAgendaDaysField multipleSlots={values.mode==="in_person"} initialDays={editItem?JSON.parse(values.agendaDays):undefined} detailsEnabled={agendaDetailsEnabled} onChange={value => change("agendaDays", value)} error={notice?.errors?.agendaDays}/><EventSpeakersField initialSpeakers={editItem?.speakers} viewerId={viewerId} photosEnabled={speakerPhotosEnabled} onBlockedChange={setSpeakerBlocked} onChange={value => change("speakers", value)} error={notice?.errors?.speakers}/></> : <div className="space-y-torch-20"><div><p className="torch-field-label">Agenda <span className="font-normal text-weldoo-muted">(optional)</span></p><button className="min-h-11 text-sm font-semibold text-weldoo-muted disabled:opacity-60" disabled title="Structured agenda is not available yet." type="button">+ Add day</button></div><div><p className="torch-field-label">Speakers <span className="font-normal text-weldoo-muted">(optional)</span></p><button className="min-h-11 text-sm font-semibold text-weldoo-muted disabled:opacity-60" disabled title="Event speakers are not available yet." type="button">+ Add speaker</button></div></div>}

      </fieldset>
      <div className="torch-create-actions mt-torch-20 flex flex-wrap items-center justify-between gap-torch-12">
        <Button disabled={actionsDisabled} onClick={cancel} variant="secondary">Cancel</Button>
        <div className="flex flex-wrap gap-torch-8"><Button disabled={actionsDisabled} name="status" type="submit" value="draft" variant="secondary">Save as draft</Button><Button disabled={actionsDisabled} name="status" type="submit" value="published"><span className="torch-mobile:hidden">Publish event</span><span className="hidden torch-mobile:inline">Publish</span></Button></div>
      </div>
      {pending ? <p className="mt-torch-12 text-sm text-weldoo-muted" role="status">Saving event…</p> : null}
    </form>
    <FeedDialog description="Your changes have not been saved. You can keep editing or leave this form." footer={<><Button onClick={() => setCancelOpen(false)} variant="ghost">Keep editing</Button><Button onClick={() => { setDirty(false); router.push(returnHref); }} variant="danger">Discard changes</Button></>} onOpenChange={setCancelOpen} open={cancelOpen} title="Leave event creation?"><p className="text-sm leading-torch-1-4 text-weldoo-slate">Keep editing to save a draft before leaving.</p></FeedDialog>
  </>;
}

export function EventCreateForm(props:React.ComponentProps<typeof EventCreateEditor>){const zone=useViewerZone();return <EventCreateEditor key={zone} {...props}/>;}
