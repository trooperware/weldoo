"use client";

import {academyDetailHref} from "@/lib/academy/navigation";
import {academyManagementHref,type AcademyManagementSelection} from "@/lib/academy/management-navigation";
import {eventCreateHref} from "@/lib/events/filters";
import { CourseDiscoveryFields } from "@/components/academy/course-discovery-fields";
import { EventPlatformField } from "@/components/events/event-platform-field";

import { EventAddressField } from "@/components/events/event-location-fields";
import { eventHasOnlineLocation } from "@/lib/events/location";
import {useViewerZone} from '@/components/app/viewer-zone';
import {localFields,toUtc} from '@/lib/time/local';
import {localAgenda,utcAgenda} from '@/lib/time/agenda';
import { EventAgendaDaysField, EventSpeakersField } from "@/components/events/event-program-fields";
import { EventAudienceField, EventExpectationsField } from "@/components/events/event-content-fields";
import { EventCoverField } from "@/components/events/event-cover-field";
import Link from "next/link";
import { eventDetailHref } from "@/lib/events/filters";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { COUNTRY_CODES, EVENT_LANGUAGES, countryLabel, languageLabel } from "@/lib/events/filters";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { AutoDismissNotice, Button, FormError, Input, Select, Textarea } from "@/components/ui";
import type {
  TrainingProviderCourseEvent,
  TrainingProviderForAcademy,
} from "@/lib/academy/provider-management";
import type { CourseEventFieldErrors } from "@/lib/validators/course-event";

type SaveState = {
  courseEventId?: string;
  errors?: CourseEventFieldErrors;
  message?: string;
  status?: "error" | "success";
};

type TrainingProviderAcademyManagerProps = {
  viewerId: string;
  selectedCourse?:TrainingProviderCourseEvent|null;
  creationId?:string|null;
  selection?:AcademyManagementSelection;
  hasNext?:boolean;
  initialItemId?:string|null;
  returnHref?:string|null;
  initialEvent?: boolean;
  metadataEnabled?: boolean;
  platformEnabled?: boolean;
  locationEnabled?: boolean;
  agendaDetailsEnabled?:boolean; speakerPhotosEnabled?:boolean;
  programEnabled?: boolean;
  contentEnabled?: boolean;
  coversEnabled?: boolean;
  courseMetadataEnabled?:boolean;
  items: TrainingProviderCourseEvent[];
  provider: TrainingProviderForAcademy;
};

const emptyCourseEvent = {
  course_roles: [],
  course_language: null,
  event_platform: null,
  event_address: null,
  agenda_days: [],
  speakers: [],
  audience_roles: [],
  expectations: [],
  cover_path: null,
  event_country: null,
  event_city: null,
  event_language: null,
  agenda: null,
  archived_at: null,
  capacity: null,
  created_at: "",
  description: "",
  duration_text: null,
  ends_at: null,
  external_registration_url: null,
  id: "",
  level: null,
  location: null,
  online_url: null,
  price_text: null,
  published_at: null,
  recording_url: null,
  starts_at: null,
  status: "draft",
  title: "",
  topics: [],
  type: "in_person_course",
  welding_processes: [],
} satisfies Partial<TrainingProviderCourseEvent> & { id: string };

function listToText(values?: string[] | null) {
  return values?.join(", ") ?? "";
}

function statusLabel(status: TrainingProviderCourseEvent["status"]) {
  if (status === "published") return "Published";
  if (status === "archived") return "Archived";
  if (status === "closed") return "Closed";
  return "Draft";
}

function typeLabel(type: TrainingProviderCourseEvent["type"]) {
  if (type === "online_course") return "Online training";
  if (type === "webinar") return "Webinar";
  if (type === "in_person_course") return "In person";
  if (type === "workshop") return "Workshop";
  return "Sector event";
}

function formatDate(value: string | null | undefined,timeZone:string) {
  if (!value) return null;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    timeZone,
  }).format(new Date(value));
}

function formatDateTimeLocal(value:string|null|undefined,zone:string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const fields=localFields(value,zone);return fields.date+"T"+fields.time;
}

function statusClasses(status: TrainingProviderCourseEvent["status"]) {
  if (status === "published") return "bg-emerald-50 text-emerald-700";
  if (status === "archived") return "bg-slate-100 text-slate-600";
  return "bg-weldoo-indigo/10 text-weldoo-indigo";
}

function TrainingProviderEditor({
  items,
  selectedCourse=null,
  creationId=null,
  selection={page:1,scope:"all"},
  hasNext=false,
  viewerId,
  initialItemId = null,
  returnHref = null,
  initialEvent = false,
  metadataEnabled = false,
  platformEnabled = false,
  locationEnabled = false,
  agendaDetailsEnabled=false, speakerPhotosEnabled=false,
  programEnabled = false,
  contentEnabled = false,
  coversEnabled = false,
  courseMetadataEnabled = false,
  provider,
}: TrainingProviderAcademyManagerProps) {
  const zone=useViewerZone();
  const router = useRouter();
  const inFlight = useRef(false);
  const noticeRef = useRef<HTMLDivElement>(null);
  const selectedItemId=initialItemId;
  const creationRequest=useRef<string|null>(creationId);
  const [locationEdit, setLocationEdit] = useState<{ itemId: string; location?: string; onlineUrl?: string; city?: string; country?: string }>({ itemId: initialItemId ?? "" });
  const [pending, setPending] = useState(false);
  const [speakerBlocked,setSpeakerBlocked]=useState(false);
  const [coverUploading, setCoverUploading] = useState(false), [coverInvalid, setCoverInvalid] = useState(false);
  const [state, setState] = useState<SaveState>({});
  const [archiveTarget, setArchiveTarget] = useState<TrainingProviderCourseEvent | null>(null);

  const [draftTarget, setDraftTarget] = useState<TrainingProviderCourseEvent | null>(null);

  useEffect(() => {
    if (state.status === "error" && !archiveTarget && !draftTarget) noticeRef.current?.focus();
  }, [state, archiveTarget, draftTarget]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? (selectedCourse?.id===selectedItemId?selectedCourse:null) ?? { ...emptyCourseEvent, type: initialEvent ? "sector_event" : "online_course" },
    [items, selectedItemId, initialEvent, selectedCourse],
  );
  const isEditing = Boolean(selectedItemId);
  const [courseType,setCourseType]=useState(selectedItem.type);
  const addressContext = locationEdit.itemId === selectedItem.id ? locationEdit : { itemId: selectedItem.id };
  function editLocation(field: "location" | "onlineUrl" | "city" | "country", value: string) {
    setLocationEdit(previous => ({ ...(previous.itemId === selectedItem.id ? previous : { itemId: selectedItem.id }), [field]: value }));
  }
  const onlineLocation = eventHasOnlineLocation(addressContext.location ?? selectedItem.location ?? provider.location, addressContext.onlineUrl ?? selectedItem.online_url);


  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || coverUploading || speakerBlocked) return;
    if (coverInvalid) { setState({ status: "error", message: "Retry the cover upload or choose to keep the previous cover before saving." }); return; }
    inFlight.current = true;
    setPending(true);
    setState({});

    try {
      const formData = new FormData(event.currentTarget);
      const localStart=String(formData.get('startsAt')??'').slice(0,10);
      try{
        for(const [key,original] of [['startsAt',selectedItem.starts_at],['endsAt',selectedItem.ends_at]] as const){
          const value=String(formData.get(key)??'');if(value)formData.set(key,toUtc(value.slice(0,10),value.slice(11,16),zone,original)??'');
        }
        if(formData.has('agendaDays'))formData.set('agendaDays',JSON.stringify(utcAgenda(JSON.parse(String(formData.get('agendaDays'))),localStart,zone,selectedItem.starts_at)));
      }catch(e){setState({status:'error',message:e instanceof Error?e.message:'Review the schedule.'});return;}
      const submitter = (event.nativeEvent as SubmitEvent).submitter;

      if (submitter instanceof HTMLButtonElement && submitter.name) {
        formData.set(submitter.name, submitter.value);
      }

      if(!selectedItemId){
        creationRequest.current??=crypto.randomUUID();
        window.history.replaceState(null,"",academyManagementHref(selection,null,returnHref,creationRequest.current));
      }
      const response = await fetch("/api/training-provider/academy", {
        body: formData,
        method: "POST",
        headers: { "X-Weldoo-Viewer": viewerId,...(!selectedItemId?{"X-Weldoo-Academy-Request":creationRequest.current!}:{}) },
      });
      const payload = (await response.json().catch(() => null)) as SaveState | null;

      if (!response.ok || payload?.status !== "success") {
        setState(payload ?? {status:"error",message:"Could not save this item. Please try again."});
        return;
      }

      setState({
        courseEventId: payload.courseEventId,
        message: payload.message ?? "Academy item saved.",
        status: "success",
      });
      if(payload.courseEventId && !selectedItemId)router.replace(academyManagementHref(selection,payload.courseEventId,returnHref),{scroll:false});
      else router.refresh();
    } catch {
      setState({
        message: "Could not save this item. Check your connection and try again.",
        status: "error",
      });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  async function updateStatus(
    courseEventId: string,
    action: "archive" | "draft" | "publish",
  ) {
    if (inFlight.current || coverUploading || speakerBlocked) return;
    inFlight.current = true;
    setPending(true);
    setState({});

    try {
      const response = await fetch(
        `/api/training-provider/academy/${courseEventId}/status`,
        {
          body: JSON.stringify({ action, expectedStatus: selectedItem.id===courseEventId?selectedItem.status:items.find(item => item.id === courseEventId)?.status }),
          headers: { "Content-Type": "application/json", "X-Weldoo-Viewer": viewerId },
          method: "PATCH",
        },
      );
      const payload = (await response.json().catch(() => null)) as SaveState | null;

      if (!response.ok || payload?.status !== "success") {
        setState(payload ?? {status:"error",message:"Could not save this item. Please try again."});
        return;
      }

      setState({
        message: payload.message ?? "Academy item status updated.",
        status: "success",
      });
      setArchiveTarget(null);
      setDraftTarget(null);
      router.refresh();
    } catch {
      setState({
        message: "Could not update this item. Check your connection and try again.",
        status: "error",
      });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <div className="grid min-w-0 gap-torch-20 torch-desktop:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm">
          <div className="border-b border-weldoo-border-light px-torch-20 py-torch-16">
            <h2 className="text-size-body font-bold text-weldoo-ink">Academy items</h2>
            <p className="mt-torch-4 text-size-meta text-weldoo-muted">
              {provider.name} · Page {selection.page} · {items.length} items shown
            </p>
          </div>
          <div className="max-h-[320px] divide-y divide-weldoo-border-light overflow-y-auto torch-desktop:max-h-[640px]">
            {selection.scope==="events"?<Link className="flex min-h-11 items-center px-torch-20 py-torch-16 text-sm font-semibold text-weldoo-indigo" href={eventCreateHref(returnHref??undefined)}>+ Create event</Link>:<button
              disabled={!selectedItemId || pending || coverUploading || speakerBlocked}
              className={[
                "flex w-full items-center justify-between gap-torch-12 px-torch-20 py-torch-16 text-left transition hover:bg-weldoo-bg",
                !selectedItemId ? "bg-weldoo-indigo/[0.06]" : "",
              ].join(" ")}
              onClick={() => {
                creationRequest.current=null;
                router.replace(academyManagementHref(selection,null,returnHref),{scroll:false});
                setState({});
              }}
              type="button"
            >
              <span>
                <span className="block text-size-ui font-bold text-weldoo-ink">
                  Create course
                </span>
                <span className="mt-torch-2 block text-size-caption text-weldoo-muted">
                  Online training, webinar, in person or workshop
                </span>
              </span>
              <span className="text-lg font-semibold text-weldoo-indigo">+</span>
            </button>}
            {items.map((item) => (
              <button
                className={[
                  "flex w-full items-start justify-between gap-torch-12 px-torch-20 py-torch-16 text-left transition hover:bg-weldoo-bg",
                  selectedItemId === item.id ? "bg-weldoo-indigo/[0.06]" : "",
                ].join(" ")}
                disabled={pending || coverUploading || speakerBlocked}
                key={item.id}
                onClick={() => {
                  router.replace(academyManagementHref(selection,item.id,returnHref),{scroll:false});
                  setState({});
                }}
                type="button"
              >
                <span className="min-w-0">
                  <span className="block truncate text-size-ui font-bold text-weldoo-ink">
                    {item.title}
                  </span>
                  <span className="mt-torch-2 block text-size-caption text-weldoo-muted">
                    {typeLabel(item.type)} · {statusLabel(item.status)}
                    {item.published_at ? ` · Published ${formatDate(item.published_at,zone)}` : ""}
                  </span>
                </span>
                <span
                  className={[
                    "shrink-0 rounded-full px-torch-10 py-torch-4 text-size-badge font-bold",
                    statusClasses(item.status),
                  ].join(" ")}
                >
                  {statusLabel(item.status)}
                </span>
              </button>
            ))}
          </div>
          <nav aria-label="Academy management pages" className="flex flex-wrap items-center justify-between gap-torch-8 border-t border-weldoo-border-light p-torch-12 text-xs">{selection.page>1?<Link className="inline-flex min-h-11 items-center px-torch-8 font-semibold text-weldoo-indigo" href={academyManagementHref({...selection,page:selection.page-1},selectedItemId,returnHref)}>Previous</Link>:null}<span>Page {selection.page}</span>{hasNext?<Link className="inline-flex min-h-11 items-center px-torch-8 font-semibold text-weldoo-indigo" href={academyManagementHref({...selection,page:selection.page+1},selectedItemId,returnHref)}>Next</Link>:null}{!items.length&&selection.page>1?<Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={academyManagementHref({...selection,page:1},selectedItemId,returnHref)}>Go to first page</Link>:null}</nav>
          {!items.length?<p className="px-torch-20 pb-torch-16 text-sm text-weldoo-muted">No items on this page.</p>:null}
          {selectedCourse&&!items.some(item=>item.id===selectedCourse.id)?<p className="px-torch-20 pb-torch-16 text-xs leading-torch-1-4 text-weldoo-muted">The item being edited is outside this page.</p>:null}
        </aside>

        {selection.scope==="events"&&!selectedItemId?<section className="min-w-0 rounded-2xl border border-weldoo-border-light bg-white p-torch-24"><h2 className="text-lg font-bold text-weldoo-ink">Select an event to edit</h2><p className="mt-torch-8 text-sm leading-torch-1-4 text-weldoo-muted">Choose an event from the list or create a new one.</p><Link className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={eventCreateHref(returnHref??undefined)}>+ Create event</Link></section>:        <section className="min-w-0 rounded-torch-lg border border-weldoo-border-light bg-white p-torch-20 shadow-weldoo-sm torch-wide:p-torch-24">
          <div className="mb-torch-20 flex flex-col gap-torch-12 border-b border-weldoo-border-light pb-torch-16 torch-wide:flex-row torch-wide:items-start torch-wide:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
                {isEditing ? "Edit Academy item" : "New course"}
              </p>
              <h2 className="mt-torch-8 break-words text-2xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
                {isEditing ? selectedItem.title : initialEvent ? "Create event" : "Create course"}
              </h2>
              <p className="mt-torch-4 text-sm text-weldoo-muted">
                Save as draft while preparing, or publish when the item is ready.
              </p>
            </div>
            {selectedItemId && selectedItem.status === "published" ? (
              <Link
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-weldoo-border-light px-torch-16 text-size-caption font-semibold text-weldoo-slate transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
                href={selectedItem.type === "sector_event" ? eventDetailHref(selectedItemId,returnHref ?? undefined) : academyDetailHref(selectedItemId,returnHref??undefined,`/training-providers/${provider.id}`)}
              >
                View public page
              </Link>
            ) : null}
          </div>

          <p className="mb-torch-16 rounded-xl bg-weldoo-bg p-torch-16 text-sm text-weldoo-slate">Organizer: <Link className="font-semibold text-weldoo-indigo" href={`/training-providers/${provider.id}`}>{provider.name}</Link>. Courses and events are published under this centre.</p>
          <div ref={noticeRef} tabIndex={-1}><FormError>{state.status === "error" ? state.message : null}</FormError></div>
          {state.status === "error" ? <button className="mb-torch-12 min-h-11 text-sm font-semibold text-weldoo-indigo" onClick={() => window.location.reload()} type="button">Reload management</button> : null}
          <AutoDismissNotice
            className="mb-torch-16"
            message={state.status === "success" ? state.message : null}
          />

          <form
            className="space-y-torch-20"
            key={selectedItem.id || "new-academy-item"}
            onSubmit={handleSubmit}
          >
            <fieldset className="min-w-0 space-y-torch-20" disabled={pending || coverUploading}>
            {contentEnabled && selectedItem.type === "sector_event" ? <EventAudienceField initialRoles={selectedItem.audience_roles} error={state.errors?.audienceRoles}/> : null}
            {coversEnabled && selectedItem.type === "sector_event" ? <EventCoverField initialPath={selectedItem.cover_path} name="coverPath" viewerId={viewerId} onUploadingChange={setCoverUploading} onInvalidChange={setCoverInvalid} disabled={pending}/> : null}
            <input name="expectedStatus" type="hidden" value={selectedItem.id ? selectedItem.status : ""} />
            <input name="courseEventId" type="hidden" value={selectedItem.id} />

            <section className="grid gap-torch-16 torch-wide:grid-cols-2">
              {selectedItem.type!=="sector_event"?<fieldset className="min-w-0 torch-wide:col-span-2"><legend className="mb-torch-8 text-sm font-semibold text-weldoo-ink">Course type</legend><input name="type" type="hidden" value={courseType}/><div className="grid grid-cols-2 gap-torch-8 torch-wide:grid-cols-4">{(["online_course","webinar","in_person_course","workshop"] as const).map(type=><button key={type} type="button" aria-pressed={courseType===type} className={`min-h-16 rounded-xl border p-torch-12 text-xs font-semibold ${courseType===type?"border-weldoo-indigo bg-weldoo-indigo/5 text-weldoo-indigo":"border-weldoo-border-light text-weldoo-slate"}`} onClick={()=>setCourseType(type)}>{typeLabel(type)}</button>)}</div>{state.errors?.type?<p role="alert" className="mt-torch-8 text-xs text-red-700">{state.errors.type}</p>:null}</fieldset>:              <Select
                defaultValue={selectedItem.type ?? "in_person_course"}
                error={state.errors?.type}
                id="type"
                label="Type"
                name="type"
              >
                <option value="sector_event">Sector event</option>
              </Select>
}
              <Select
                defaultValue={selectedItem.level ?? ""}
                error={state.errors?.level}
                id="level"
                label="Level"
                name="level"
              >
                <option value="">No level</option>
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </section>

            {courseMetadataEnabled && selectedItem.type !== "sector_event" ? <CourseDiscoveryFields roles={selectedItem.course_roles} language={selectedItem.course_language} errors={state.errors}/> : null}
            <Input
              defaultValue={selectedItem.title ?? ""}
              error={state.errors?.title}
              id="title"
              label="Title"
              maxLength={180}
              minLength={3}
              required
              name="title"
              placeholder="Advanced TIG Welding - Stainless & Aluminium"
            />

            <Textarea
              defaultValue={selectedItem.description ?? ""}
              error={state.errors?.description}
              id="description"
              label="Description"
              maxLength={10000}
              minLength={20}
              required
              name="description"
              placeholder="Describe the course objective, audience, format, and outcome."
              rows={5}
            />
            {contentEnabled && selectedItem.type === "sector_event" ? <EventExpectationsField initialPoints={selectedItem.expectations} error={state.errors?.expectations}/> : null}

            {programEnabled && selectedItem.type === "sector_event" ? <><EventAgendaDaysField multipleSlots={!selectedItem.online_url && selectedItem.location!=="Online"} detailsEnabled={agendaDetailsEnabled} key={zone} initialDays={localAgenda(selectedItem.agenda_days??[],selectedItem.starts_at,zone)} error={state.errors?.agendaDays}/><EventSpeakersField viewerId={viewerId} photosEnabled={speakerPhotosEnabled} onBlockedChange={setSpeakerBlocked} initialSpeakers={selectedItem.speakers} error={state.errors?.speakers}/></> : null}
            {(!programEnabled || selectedItem.type !== "sector_event" || selectedItem.agenda) ? <Textarea
              defaultValue={selectedItem.agenda ?? ""}
              error={state.errors?.agenda}
              id="agenda"
              label={programEnabled && selectedItem.type === "sector_event" ? "Existing agenda notes" : "Agenda or content"}
              name="agenda"
              placeholder="Day 1 - TIG process theory&#10;Day 2 - Aluminium techniques&#10;Day 3 - Qualification test"
              rows={4}
            /> : null}

            {metadataEnabled && (!courseMetadataEnabled || selectedItem.type === "sector_event") ? <fieldset className="mb-torch-16 grid gap-torch-16 torch-wide:grid-cols-3">
              <legend className="mb-torch-12 text-sm font-semibold text-weldoo-ink">Event discovery details (optional)</legend>
              <Select defaultValue={selectedItem.event_country ?? ""} error={state.errors?.eventCountry} id="eventCountry" label="Country" name="eventCountry" onChange={event => editLocation("country", event.target.value)}><option value="">Not specified</option>{COUNTRY_CODES.map(code=><option key={code} value={code}>{countryLabel(code)}</option>)}</Select>
              <Input defaultValue={selectedItem.event_city ?? ""} error={state.errors?.eventCity} id="eventCity" label="City" maxLength={120} name="eventCity" onChange={event => editLocation("city", event.target.value)}/>
              <Select defaultValue={selectedItem.event_language ?? ""} error={state.errors?.eventLanguage} id="eventLanguage" label="Language" name="eventLanguage"><option value="">Not specified</option>{EVENT_LANGUAGES.map(code=><option key={code} value={code}>{languageLabel(code)}</option>)}</Select>
            </fieldset> : null}
            <p className="text-xs leading-torch-1-4 text-weldoo-muted">Dates and times are shown in {zone}.</p>
            <section className="grid gap-torch-16 torch-wide:grid-cols-2">
              <Input
                defaultValue={formatDateTimeLocal(selectedItem.starts_at,zone)}
                error={state.errors?.startsAt}
                id="startsAt"
                label={'Starts at ('+zone+')'}
                name="startsAt"
                type="datetime-local"
              />
              <Input
                defaultValue={formatDateTimeLocal(selectedItem.ends_at,zone)}
                error={state.errors?.endsAt}
                id="endsAt"
                label={'Ends at ('+zone+')'}
                name="endsAt"
                type="datetime-local"
              />
              <Input
                defaultValue={selectedItem.duration_text ?? ""}
                error={state.errors?.durationText}
                id="durationText"
                label="Duration"
                name="durationText"
                placeholder="3 days"
              />
              <Input
                defaultValue={selectedItem.capacity ?? ""}
                error={state.errors?.capacity}
                id="capacity"
                label="Capacity"
                min={1}
                max={2147483647}
                name="capacity"
                placeholder="16"
                type="number"
              />
            </section>

            <section className="grid gap-torch-16 torch-wide:grid-cols-2">
              <Input
                defaultValue={selectedItem.location ?? provider.location ?? ""}
                error={state.errors?.location}
                id="location"
                label="Location"
                name="location"
                onChange={event => editLocation("location", event.target.value)}
                placeholder="Barcelona, Spain"
              />
              {locationEnabled && selectedItem.type === "sector_event" ? <EventAddressField initialAddress={selectedItem.event_address} city={metadataEnabled ? addressContext.city ?? selectedItem.event_city : ""} country={metadataEnabled ? addressContext.country ?? selectedItem.event_country : ""} virtual={onlineLocation} error={state.errors?.eventAddress}/> : null}
              <Input
                defaultValue={selectedItem.price_text ?? ""}
                error={state.errors?.priceText}
                id="priceText"
                label="Price text"
                name="priceText"
                placeholder="EUR 320 or Free"
              />
              {platformEnabled && selectedItem.type === "sector_event" ? <EventPlatformField initialValue={selectedItem.event_platform} virtual={onlineLocation} error={state.errors?.eventPlatform}/> : null}
              <Input
                defaultValue={selectedItem.online_url ?? ""}
                error={state.errors?.onlineUrl}
                id="onlineUrl"
                label="Online URL"
                name="onlineUrl"
                onChange={event => editLocation("onlineUrl", event.target.value)}
                placeholder="https://..."
                type="url"
              />
              <Input
                defaultValue={selectedItem.external_registration_url ?? ""}
                error={state.errors?.externalRegistrationUrl}
                id="externalRegistrationUrl"
                label="External registration URL"
                name="externalRegistrationUrl"
                placeholder="https://..."
                type="url"
              />
              <Input
                defaultValue={selectedItem.recording_url ?? ""}
                error={state.errors?.recordingUrl}
                id="recordingUrl"
                label="Recording URL"
                name="recordingUrl"
                placeholder="https://..."
                type="url"
              />
            </section>

            <section className="grid gap-torch-16 torch-wide:grid-cols-2">
              <Textarea
                defaultValue={listToText(selectedItem.welding_processes)}
                error={state.errors?.weldingProcesses}
                id="weldingProcesses"
                label="Welding processes"
                name="weldingProcesses"
                placeholder="TIG, MIG/MAG, SMAW"
                rows={3}
              />
              <Textarea
                defaultValue={listToText(selectedItem.topics)}
                error={state.errors?.topics}
                id="topics"
                label="Topics"
                name="topics"
                placeholder="EN ISO 9606-1, WPS, PQR"
                rows={3}
              />
            </section>

            <div className="flex flex-wrap items-center gap-torch-8 border-t border-weldoo-border-light pt-torch-20">
              {selectedItem.status !== "published" ? <Button disabled={pending || coverUploading || speakerBlocked} name="status" type="submit" value="draft" variant="ghost">Save draft</Button> : null}
              <Button disabled={pending || coverUploading || speakerBlocked} name="status" type="submit" value="published">
                {selectedItem.status === "published" ? "Save changes" : "Publish"}
              </Button>
              {selectedItemId && selectedItem.status !== "draft" ? (
                <Button
                  disabled={pending || coverUploading || speakerBlocked}
                  onClick={() => {setState({});setDraftTarget(selectedItem as TrainingProviderCourseEvent);}}
                  type="button"
                  variant="ghost"
                >
                  Move to draft
                </Button>
              ) : null}
              {selectedItemId && selectedItem.status !== "archived" ? (
                <Button
                  disabled={pending || coverUploading || speakerBlocked}
                  onClick={() => {setState({});setArchiveTarget(selectedItem as TrainingProviderCourseEvent);}}
                  type="button"
                  variant="danger"
                >
                  Archive
                </Button>
              ) : null}
            </div>
            </fieldset>
          </form>
        </section>}
      </div>

      <FeedDialog
        busy={pending}
        description="Archiving removes the item from public Events and Academy listings. It can be restored later by publishing it again."
        footer={
          <>
            <Button disabled={pending || coverUploading || speakerBlocked} onClick={() => setArchiveTarget(null)} variant="ghost">
              Cancel
            </Button>
            <Button
              disabled={pending || !archiveTarget}
              onClick={() => {
                if (archiveTarget) void updateStatus(archiveTarget.id, "archive");
              }}
              variant="danger"
            >
              Archive item
            </Button>
          </>
        }
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        open={Boolean(archiveTarget)}
        title="Archive Academy item?"
      >
        <FormError>{state.status === "error" ? state.message : null}</FormError>
        <p className="text-sm leading-torch-1-4 text-weldoo-muted">
          Are you sure you want to archive{" "}
          <span className="font-semibold text-weldoo-ink">{archiveTarget?.title}</span>?
          Users will no longer find it in Events or Academy while it is archived.
        </p>
      </FeedDialog>
      <FeedDialog busy={pending} open={Boolean(draftTarget)} onOpenChange={open => {if (!open) setDraftTarget(null);}} title="Move this item to draft?" description="This removes the public detail and listing until you publish it again. Saved items and interests are retained." footer={<><Button disabled={pending || coverUploading || speakerBlocked} variant="ghost" onClick={() => setDraftTarget(null)}>Keep current status</Button><Button disabled={pending || coverUploading || speakerBlocked} variant="danger" onClick={() => {if(draftTarget) void updateStatus(draftTarget.id,"draft");}}>Move to draft</Button></>}>
        <FormError>{state.status === "error" ? state.message : null}</FormError><p className="text-sm text-weldoo-slate">{draftTarget?.title}</p>
      </FeedDialog>
    </>
  );
}

export function TrainingProviderAcademyManager(props:React.ComponentProps<typeof TrainingProviderEditor>){const zone=useViewerZone();return <TrainingProviderEditor key={zone} {...props}/>;}
