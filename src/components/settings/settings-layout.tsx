import type { ReactNode } from "react";
import type { SettingsTab } from "@/lib/settings/navigation";

export function SettingsIcon({ tab }: { tab: SettingsTab }) {
  const paths: Record<SettingsTab, ReactNode> = {
    account: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
    notifications: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4"/></>,
    privacy: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>,
    appearance: <><circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
    subscription: <><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></>,
  };
  return <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[tab]}</svg>;
}

export function SettingsCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="min-w-0 overflow-hidden rounded-2xl border border-weldoo-border-light bg-white shadow-weldoo-sm">
    <header className="border-b border-weldoo-border-light px-torch-16 pb-torch-16 pt-torch-20 torch-wide:px-torch-24">
      <h2 className="mb-torch-2 text-size-body font-bold text-weldoo-ink">{title}</h2>
      <p className="text-size-meta leading-torch-1-4 text-weldoo-muted">{description}</p>
    </header>
    <div className="divide-y divide-weldoo-border-light">{children}</div>
  </section>;
}

export function SettingsRow({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-torch-16 gap-y-torch-8 px-torch-16 py-torch-16 torch-wide:px-torch-24">
    <div className="min-w-0 flex-1 basis-32">
      <p className="torch-field-label">{label}</p>
      {description ? <p className="mt-torch-2 text-size-caption leading-torch-1-4 text-weldoo-muted">{description}</p> : null}
    </div>
    <div className="min-w-0 max-w-full text-size-ui text-weldoo-slate [overflow-wrap:anywhere]">{children}</div>
  </div>;
}

export function SettingsComingSoon({ title, description, items }: { title: string; description: string; items: readonly string[] }) {
  return <SettingsCard title={title} description={description}>
    <div className="px-torch-16 py-torch-20 torch-wide:px-torch-24">
      <p className="mb-torch-12 inline-flex rounded-full bg-weldoo-indigo/5 px-torch-12 py-torch-4 text-xs font-semibold text-weldoo-indigo">Coming soon</p>
      <ul className="space-y-torch-8 text-size-ui leading-torch-1-4 text-weldoo-slate">{items.map(item => <li key={item}>{item}</li>)}</ul>
    </div>
  </SettingsCard>;
}
