"use client";

import { useState } from "react";
import { EVENT_PLATFORMS, eventPlatformLabel } from "@/lib/events/platform";

export function EventPlatformField({ initialValue, value, onChange, virtual, error }: {
  initialValue?: string | null;
  value?: string;
  onChange?: (value: string) => void;
  virtual: boolean;
  error?: string;
}) {
  const [localValue, setLocalValue] = useState(initialValue ?? "");
  const selected = value ?? localValue;
  if (!virtual) return <input name="eventPlatform" type="hidden" value=""/>;
  function select(next: string) { setLocalValue(next); onChange?.(next); }
  const chip = "min-h-11 rounded-full border-[1.5px] px-torch-14 text-size-meta font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo";
  return <fieldset aria-describedby={`event-platform-hint${error ? " event-platform-error" : ""}`} className="min-w-0 torch-wide:col-span-2" id="event-eventPlatform">
    <legend className="mb-torch-8 torch-field-label">Platform</legend>
    <input name="eventPlatform" type="hidden" value={selected}/>
    <div className="flex flex-wrap gap-torch-8">
      <button className={`${chip} cursor-not-allowed border-weldoo-border-light bg-weldoo-bg text-weldoo-muted`} disabled type="button" title="Weldoo rooms are not available yet.">Weldoo</button>
      {EVENT_PLATFORMS.map(platform => <button aria-pressed={selected === platform} className={`${chip} ${selected === platform ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-[var(--torch-border)] bg-white text-weldoo-slate hover:border-weldoo-indigo hover:text-weldoo-indigo"}`} key={platform} onClick={() => select(platform)} type="button">{eventPlatformLabel(platform)}</button>)}

    </div>
    <p className="mt-torch-8 text-xs leading-torch-1-4 text-weldoo-muted" id="event-platform-hint">Choose the service for your existing meeting link. Weldoo rooms are not available yet.</p>
    {error ? <p className="mt-torch-4 text-sm text-red-600" id="event-platform-error" role="alert">{error}</p> : null}
  </fieldset>;
}
