"use client";
import { useEffect, useState } from "react";
export function EventsLoading() {
  const [visible,setVisible]=useState(false);
  useEffect(()=>{const timer=setTimeout(()=>setVisible(true),300);return()=>clearTimeout(timer);},[]);
  if(!visible)return <section aria-busy="true" aria-label="Loading events" className="min-h-80"/>;
  return (
    <section aria-busy="true" aria-label="Loading events" className="min-w-0">
      <p className="mb-torch-16 text-sm text-weldoo-muted" role="status">Loading events…</p>
      <div aria-hidden="true" className="grid grid-cols-2 gap-torch-8 torch-wide:gap-torch-16 torch-desktop:grid-cols-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="overflow-hidden rounded-lg border border-weldoo-border-light bg-white torch-wide:rounded-2xl" key={index}>
            <div className="h-[var(--torch-event-image)] bg-weldoo-bg-strong motion-safe:animate-pulse" />
            <div className="space-y-torch-12 p-torch-16"><div className="h-3 w-3/4 rounded bg-weldoo-bg-strong" /><div className="h-10 rounded bg-weldoo-bg-strong" /><div className="h-11 rounded-full border border-weldoo-border-light" /></div>
          </div>
        ))}
      </div>
    </section>
  );
}
