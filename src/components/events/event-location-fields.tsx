"use client";

import { useState } from "react";
import { Input } from "@/components/ui";
import { eventAddressLine, eventMapHref, type EventMapLocation } from "@/lib/events/location";

export function EventMapPreview({ address, city, country }: EventMapLocation) {
  const href = eventMapHref({ address, city, country });
  if (!href) return null;
  return <div className="min-w-0"><p className="mb-torch-6 torch-field-label">Location preview</p><a className="flex min-h-11 min-w-0 items-start gap-torch-10 rounded-lg bg-[var(--torch-bg)] px-torch-14 py-torch-10 text-size-meta font-medium leading-torch-1-4 text-weldoo-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo" href={href} rel="noopener noreferrer" target="_blank"><svg aria-hidden="true" className="mt-torch-2 h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg><span className="min-w-0 [overflow-wrap:anywhere]">View on Google Maps — {eventAddressLine({ address, city, country })}</span></a></div>;
}

export function EventAddressField({ initialAddress, city, country, virtual, error }: EventMapLocation & { initialAddress?: string | null; virtual: boolean; error?: string }) {
  const [address, setAddress] = useState(initialAddress ?? "");
  if (virtual) return <div className="min-w-0 torch-wide:col-span-2"><input name="eventAddress" type="hidden" value=""/><p className="text-xs leading-torch-1-4 text-weldoo-muted">Street address is not used for online events.</p></div>;
  return <div className="min-w-0 space-y-torch-12 torch-wide:col-span-2"><Input error={error} id="event-eventAddress" label="Address" maxLength={240} name="eventAddress" onChange={event => setAddress(event.target.value)} placeholder="Street and number" value={address}/><EventMapPreview address={address} city={city} country={country}/></div>;
}
