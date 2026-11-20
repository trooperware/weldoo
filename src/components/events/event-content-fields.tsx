"use client";

import { useId, useState } from "react";
import { EVENT_AUDIENCE_ROLES, EVENT_EXPECTATION_LENGTH, EVENT_EXPECTATION_LIMIT } from "@/lib/events/content";

export function EventAudienceField({ initialRoles = [], onChange, error, disabled=false }: { disabled?:boolean; initialRoles?: string[]; onChange?: (value: string) => void; error?: string }) {
  const [roles, setRoles] = useState(initialRoles);
  function select(next: string[]) { setRoles(next); onChange?.(JSON.stringify(next)); }
  return <fieldset disabled={disabled} title={disabled?"Event audience is not available yet.":undefined} className="min-w-0" id="event-audienceRoles" tabIndex={-1} aria-describedby={error ? "event-audience-error" : undefined}>
    <legend className="mb-torch-8 torch-field-label">Who is this event for?</legend>
    <input name="audienceRoles" type="hidden" value={JSON.stringify(roles)}/>
    <div className="flex flex-wrap gap-torch-8">{[{ value: "all", label: "All roles" }, ...EVENT_AUDIENCE_ROLES].map(role => {
      const selected = role.value === "all" ? !roles.length : roles.includes(role.value);
      return <button aria-pressed={selected} className={`inline-flex min-h-11 max-w-full items-center rounded-full border-[1.5px] px-torch-12 py-torch-8 text-left text-size-meta font-medium leading-torch-1-4 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo disabled:opacity-50 ${selected ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-[var(--torch-border)] bg-white text-weldoo-slate hover:border-weldoo-indigo hover:bg-[var(--torch-bg2)]"}`} key={role.value} onClick={() => select(role.value === "all" ? [] : selected ? roles.filter(value => value !== role.value) : [...roles, role.value])} type="button">{role.label}</button>;
    })}</div>
    {error ? <p className="mt-torch-8 text-xs text-red-700" id="event-audience-error" role="alert">{error}</p> : null}
  </fieldset>;
}

export function EventExpectationsField({ initialPoints = [], onChange, error, disabled=false }: { disabled?:boolean; initialPoints?: string[]; onChange?: (value: string) => void; error?: string }) {
  const id = useId();
  const [points, setPoints] = useState(initialPoints), [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const serialized = (items: string[], text: string) => JSON.stringify(text.trim() ? [...items, text.trim()] : items);
  function update(items: string[], text: string) { setPoints(items); setDraft(text); setLocalError(null); onChange?.(serialized(items, text)); }
  function add() {
    if (!draft.trim()) return;
    if (points.length >= EVENT_EXPECTATION_LIMIT) { setLocalError("Use up to 12 expectation points."); return; }
    if (points.includes(draft.trim())) { setLocalError("This point is already in the list."); return; }
    update([...points, draft.trim()], "");
  }
  const message = localError ?? error;
  return <div className="min-w-0">
    <label className="mb-torch-8 block torch-field-label" htmlFor="event-expectations">What to expect <span className="font-normal">(optional)</span></label>
    <input name="expectations" type="hidden" value={serialized(points, draft)}/>
    {points.length ? <ul className="mb-torch-8 space-y-torch-6" aria-label="Expectation points">{points.map((point, index) => <li className="flex min-w-0 items-center gap-torch-8 rounded-lg bg-[var(--torch-bg)] py-torch-4 pl-torch-12 pr-torch-4" key={`${index}:${point}`}><span aria-hidden="true" className="text-weldoo-indigo">•</span><span className="min-w-0 flex-1 text-size-meta leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]">{point}</span><button disabled={disabled} aria-label={`Remove expectation ${index + 1}`} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-xl text-weldoo-muted hover:bg-white focus-visible:outline-2 focus-visible:outline-weldoo-indigo" onClick={() => update(points.filter((_, position) => position !== index), draft)} type="button">×</button></li>)}</ul> : null}
    <div className="flex min-w-0 gap-torch-8"><input disabled={disabled} aria-describedby={`${id}-hint${message ? ` ${id}-error` : ""}`} aria-invalid={Boolean(message)} className="h-11 min-w-0 flex-1 rounded-lg border-[1.5px] border-weldoo-border-light bg-weldoo-bg px-torch-12 text-size-ui outline-none focus:border-weldoo-indigo focus:ring-2 focus:ring-weldoo-indigo/10" id="event-expectations" maxLength={EVENT_EXPECTATION_LENGTH} onChange={event => update(points, event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder="e.g. 40+ speakers from leading companies…" value={draft}/><button disabled={disabled} aria-label="Add expectation" className="min-h-11 shrink-0 rounded-lg border-[1.5px] border-dashed border-[var(--torch-border-focus)] px-torch-14 text-size-meta font-semibold text-weldoo-muted hover:border-weldoo-indigo hover:text-weldoo-indigo focus-visible:outline-2 focus-visible:outline-weldoo-indigo" onClick={add} type="button">+ Add</button></div>
    <p className="mt-torch-6 text-xs leading-torch-1-4 text-weldoo-muted" id={`${id}-hint`}>Up to 12 points, 300 characters each. Text in the field is included when you save.</p>
    {message ? <p className="mt-torch-6 text-xs text-red-700" id={`${id}-error`} role="alert">{message}</p> : null}
  </div>;
}
