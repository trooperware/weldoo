import type { ReactNode } from "react";
import { AccountTypeBadge } from "@/components/ui/account-type-badge";
import Link from "next/link";

import { PublicProfileImage } from "@/components/profile/public-profile-image";

type PublicProfileTone = "company" | "professional" | "training";

type PublicProfileMetaItem = {
  href?: string;
  label: string;
  type: "link" | "location" | "role";
};

type PublicProfileHeaderCardProps = {
  actions: ReactNode;
  avatarShape?: "round" | "square";
  avatarUrl: string | null;
  badges?: ReactNode;
  coverUrl: string | null;
  headline?: string | null;
  initials: string;
  metaItems: PublicProfileMetaItem[];
  name: string;
  tone: PublicProfileTone;
  typeLabel: string;
  tabs?: ReactNode;
  photoAction?: ReactNode;
  coverAction?: ReactNode;
  coverPosition?: { x: number; y: number };
  connectionSummary?: ReactNode;
};

type PublicProfileStat = {
  label: string;
  value: string;
};

type PublicProfileStatsCardProps = {
  stats: PublicProfileStat[];
};

type PublicProfileSectionCardProps = {
  action?: ReactNode;
  children: ReactNode;
  title: string;
};

const coverToneClasses: Record<PublicProfileTone, string> = {
  company: "bg-torch-gradient-ocean",
  professional: "bg-torch-gradient-ocean",
  training: "bg-torch-gradient-ocean",
};

function MetaIcon({ type }: { type: PublicProfileMetaItem["type"] }) {
  if (type === "location") {
    return (
      <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
        <path
          d="M12 21s7-5.2 7-12a7 7 0 0 0-14 0c0 6.8 7 12 7 12Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <circle cx="12" cy="9" r="2.3" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  if (type === "link") {
    return (
      <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
        <path
          d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
      <rect
        height="14"
        rx="2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        width="18"
        x="3"
        y="7"
      />
      <path
        d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function PublicProfileHeaderCard({
  actions,
  avatarShape = "round",
  avatarUrl,
  badges,
  coverUrl,
  headline,
  initials,
  metaItems,
  name,
  tone,
  typeLabel,
  tabs,
  photoAction,
  coverAction,
  coverPosition = { x: 50, y: 50 },
  connectionSummary,
}: PublicProfileHeaderCardProps) {
  return (
    <article aria-label={`${typeLabel} profile`} className="overflow-hidden rounded-2xl border border-weldoo-border-light bg-white shadow-weldoo-sm torch-mobile:rounded-none torch-mobile:border-x-0">
      <div className={`relative h-[120px] ${coverToneClasses[tone]}`}>
        <PublicProfileImage className="h-full w-full object-cover" src={coverUrl} style={{ objectPosition: `${coverPosition.x}% ${coverPosition.y}%` }} />
        {coverAction}
      </div>

      <div className="relative px-torch-16 pb-torch-20 torch-wide:px-torch-32 torch-wide:pb-torch-24">
        <div className="relative mb-torch-12 -mt-torch-48 inline-block">
          <div
            className={`flex h-24 w-24 items-center justify-center overflow-hidden border-4 border-white bg-torch-gradient-indigo text-size-auth-title-m font-extrabold text-white shadow-weldoo-md ${
              avatarShape === "square" ? "rounded-torch-sm" : "rounded-full"
            }`}
          >
            <PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={initials} src={avatarUrl} />
          </div>
          {photoAction}
        </div>

        <div className="flex flex-col gap-torch-16 torch-wide:flex-row torch-wide:items-start torch-wide:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-torch-10 gap-y-torch-4">
              <h1 className="text-size-title font-extrabold leading-torch-1-2 tracking-[-0.4px] text-weldoo-ink [overflow-wrap:anywhere]">
                {name}
              </h1>
              <AccountTypeBadge type={typeLabel === "Company" ? "company" : typeLabel === "School" ? "training_provider" : typeLabel === "Professional" ? "professional" : null} />
            </div>
            {headline ? (
              <p className="mt-torch-4 text-size-body font-normal leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]">
                {headline}
              </p>
            ) : null}
            {metaItems.length ? (
              <div className="mt-torch-12 flex flex-wrap items-center gap-x-torch-14 gap-y-torch-8 text-size-ui font-normal text-torch-muted">
                {metaItems.map((item) => (
                  <span key={`${item.type}-${item.label}`} className="inline-flex min-w-0 items-start gap-torch-6 [&>svg]:mt-torch-2 [&>svg]:shrink-0">
                    <MetaIcon type={item.type} />
                    {item.href && /^https?:\/\//i.test(item.href) ? (
                      <a className="min-w-0 text-weldoo-indigo hover:underline [overflow-wrap:anywhere]" href={item.href} rel="noreferrer" target="_blank">{item.label}</a>
                    ) : <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}</span>}
                  </span>
                ))}
              </div>
            ) : null}
            {connectionSummary ? <div className="mt-torch-8">{connectionSummary}</div> : null}
            {badges ? <div className="mt-torch-16 flex flex-wrap gap-torch-8 [&>span]:h-auto [&>span]:min-h-7 [&>span]:max-w-full [&>span]:py-torch-4 [&>span]:[overflow-wrap:anywhere]">{badges}</div> : null}
          </div>

          <div className={"flex max-w-full flex-wrap gap-torch-8 torch-wide:max-w-[46%] torch-wide:shrink-0 torch-wide:justify-end [&>a]:max-w-full [&>a]:text-center [&>a]:[overflow-wrap:anywhere] "+(photoAction?"absolute right-torch-16 top-8 torch-wide:right-8":"")}>
            {actions}
          </div>
        </div>
      </div>
      {tabs}
    </article>
  );
}

export function PublicProfileStatsCard({ stats }: PublicProfileStatsCardProps) {
  const columnsClass = stats.length === 4 ? "torch-wide:grid-cols-4" : "torch-wide:grid-cols-3";

  return (
    <section className={`grid grid-cols-2 overflow-hidden rounded-2xl border border-weldoo-border-light bg-white shadow-weldoo-sm ${columnsClass}`}>
      {stats.map((stat, index) => (
        <div
          className={`min-w-0 border-weldoo-border-light px-torch-16 py-torch-16 torch-wide:px-torch-20 torch-wide:border-t-0 ${index % 2 === 1 ? "border-l" : ""} ${index >= 2 ? "border-t" : ""} ${index > 0 ? "torch-wide:border-l" : ""}`}
          key={stat.label}
        >
          <p className="text-xl font-extrabold leading-torch-1-4 text-weldoo-ink [overflow-wrap:anywhere]">
            {stat.value}
          </p>
          <p className="mt-torch-4 text-size-caption font-semibold uppercase tracking-[0.08em] text-torch-muted">
            {stat.label}
          </p>
        </div>
      ))}
    </section>
  );
}

export function PublicProfileSectionCard({
  action,
  children,
  title,
}: PublicProfileSectionCardProps) {
  return (
    <section className="rounded-2xl border border-weldoo-border-light bg-white px-torch-16 py-torch-20 shadow-weldoo-sm torch-wide:px-torch-32 torch-wide:py-torch-24 torch-mobile:rounded-none torch-mobile:border-x-0">
      <div className="mb-torch-20 flex items-start justify-between gap-torch-16">
        <h2 className="min-w-0 text-size-section-title font-bold tracking-[-0.2px] text-weldoo-ink [overflow-wrap:anywhere]">{title}</h2>
        {action}
      </div>
      <div className="min-w-0 [overflow-wrap:anywhere]">{children}</div>
    </section>
  );
}

export function PublicProfileAboutCard({
  children,
  description,
  editHref,
  editAction,
  organisation = false,
}: {
  children?: ReactNode;
  description?: string | null;
  editHref?: string;
  editAction?: ReactNode;
  organisation?: boolean;
}) {
  return (
    <PublicProfileSectionCard
      action={editAction ?? (editHref ? (
        <Link aria-label="Edit About" className="inline-flex h-8 shrink-0 items-center gap-torch-6 rounded-full border border-weldoo-border-light px-torch-12 text-size-caption font-semibold text-weldoo-slate transition hover:border-weldoo-indigo hover:bg-weldoo-indigo/5 hover:text-weldoo-indigo" href={editHref}>
          <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="m18 2 4 4-12 12-5 1 1-5Z"/></svg>
          Edit
        </Link>
      ) : null)}
      title="About"
    >
      {(!organisation || description?.trim()) ? <p className={`whitespace-pre-line text-size-body-long leading-torch-1-6 ${description?.trim() ? "text-weldoo-ink" : "text-weldoo-muted"}`}>
        {description?.trim() ? description : "No description added yet."}
      </p> : null}
      {children ? <div className={organisation ? (description?.trim() ? "mt-torch-20" : "") : "mt-torch-20 border-t border-weldoo-border-light pt-torch-20"}>{children}</div> : null}
    </PublicProfileSectionCard>
  );
}
