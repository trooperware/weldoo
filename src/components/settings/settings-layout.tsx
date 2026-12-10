import type { ReactNode } from "react";
import type { SettingsTab } from "@/lib/settings/navigation";

export function SettingsIcon({ tab }: { tab: SettingsTab }) {
  const paths: Record<SettingsTab, ReactNode> = {
    account: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
    notifications: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4"/></>,
    privacy: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>,
    appearance: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 7.2l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.91 10H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></>,
    subscription: <><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></>,
  };
  return <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[tab]}</svg>;
}

export function SettingsCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="min-w-0 overflow-hidden rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm">
    <header className="border-b border-weldoo-border-light px-torch-16 pb-torch-16 pt-torch-20 torch-wide:px-torch-24">
      <h2 className="mb-torch-2 text-[15.4px] font-bold text-weldoo-ink">{title}</h2>
      <p className="text-[12.1px] leading-torch-1-4 text-weldoo-muted">{description}</p>
    </header>
    <div className="divide-y divide-weldoo-border-light">{children}</div>
  </section>;
}

export function SettingsRow({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-torch-16 gap-y-torch-8 px-torch-16 py-torch-16 torch-wide:px-torch-24">
    <div className="min-w-0 flex-1 basis-32">
      <p className="text-[13.2px] font-medium leading-torch-1-4 text-weldoo-ink">{label}</p>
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
