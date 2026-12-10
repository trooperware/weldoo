import Link from "next/link";

import { ConnectionActionButton } from "@/components/network/connection-action-button";
import { MutualConnectionsButton } from "@/components/network/mutual-connections-button";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import type { NetworkDirectoryItem } from "@/lib/network/queries";

export function NetworkCard({ item }: { item: NetworkDirectoryItem }) {

  return (
    <article className="group relative flex min-w-0 flex-col items-center overflow-hidden rounded-torch-lg border border-weldoo-border-light torch-mobile:border-0 bg-white text-center shadow-weldoo-sm torch-mobile:shadow-none transition torch-wide:hover:-translate-y-0.5 hover:border-[var(--torch-border-strong)] torch-wide:hover:shadow-weldoo-md focus-within:ring-2 focus-within:ring-weldoo-indigo motion-reduce:transform-none torch-wide:rounded-torch-lg">
      <Link prefetch={false}
        aria-label={`View ${item.name} profile`}
        className="absolute inset-0 z-0 rounded-inherit focus-visible:outline-none"
        href={item.href}
      />
      <div
        className={[
          "pointer-events-none relative h-[var(--torch-h-topbar)] w-full shrink-0 overflow-hidden",
          item.type === "professional"
            ? "bg-torch-gradient-night"
            : item.type === "company"
              ? "bg-torch-gradient-deep"
              : "bg-torch-gradient-forest",
        ].join(" ")}
      >
        <PublicProfileImage className="h-full w-full object-cover" src={item.coverUrl} />
      </div>
      <div className="pointer-events-none relative -mt-[var(--torch-person-avatar-overlap)] mb-torch-10 flex h-[var(--torch-avatar-card)] w-[var(--torch-avatar-card)] shrink-0 items-center justify-center overflow-hidden rounded-full torch-mobile:border-[3px] border-white bg-torch-gradient-ocean text-size-auth-title font-extrabold text-white">
        <PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={item.initials} src={item.avatarUrl} />
      </div>

      <div className="pointer-events-none relative flex w-full min-w-0 flex-1 flex-col items-center px-torch-12 pb-torch-14 torch-wide:px-torch-14 torch-wide:pb-torch-16">
        {item.statusLabel ? (
          <span className={`mb-torch-8 max-w-full rounded-full border px-torch-8 py-torch-2 text-size-badge font-semibold [overflow-wrap:anywhere] ${item.statusLabel === "Open to work" || item.statusLabel === "Available" ? "border-green-200 bg-green-50 text-green-800" : "border-weldoo-border-light bg-weldoo-bg text-weldoo-slate"}`}>
            {item.statusLabel}
          </span>
        ) : null}
        <h2 className="w-full text-size-ui font-bold leading-torch-1-4 tracking-[-0.1px] text-weldoo-ink [overflow-wrap:anywhere]" title={item.name}>{item.name}</h2>
        <p className="mt-torch-4 w-full text-size-caption font-medium leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]" title={item.description ?? undefined}>{item.description?.trim() || ""}</p>
        {item.organisationName?.trim() ? <p className="mt-torch-2 mb-torch-8 w-full text-size-caption leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{item.organisationName}</p> : null}
        <div className="pointer-events-auto relative z-torch-raised mt-auto w-full pt-torch-4">
          <MutualConnectionsButton muted count={item.mutualCount} name={item.name} profileId={item.targetProfileId} />
          {item.canConnect ? (
            <ConnectionActionButton item={item} recipientAvatarUrl={item.avatarUrl} recipientInitials={item.initials} recipientName={item.name} recipientRole={[item.description,item.organisationName].filter(Boolean).join(" · ")} />
          ) : null}
        </div>
      </div>
    </article>
  );
}
