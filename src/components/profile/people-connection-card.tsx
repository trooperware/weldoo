import Link from "next/link";

import { ProfileMessageButton } from "@/components/messages/profile-message-button";
import { RemoveConnectionButton } from "@/components/network/remove-connection-button";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import type { ProfilePerson } from "@/lib/profile/own-tab-queries";

export function PeopleConnectionCard({ person }: { person: ProfilePerson }) {
  const initials = person.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
  const cover = person.type === "company" ? "bg-torch-gradient-deep"
    : person.type === "training_provider" ? "bg-torch-gradient-forest"
      : "bg-torch-gradient-night";

  return <article className="relative flex min-w-0 flex-col items-center overflow-hidden rounded-lg border border-weldoo-border-light bg-white text-center shadow-weldoo-sm transition hover:-translate-y-0.5 hover:border-[var(--torch-border-strong)] hover:shadow-weldoo-md focus-within:ring-2 focus-within:ring-weldoo-indigo motion-reduce:transform-none torch-wide:rounded-2xl">
    {person.href ? <Link prefetch={false} aria-label={`View ${person.name} profile`} className="absolute inset-0 z-0 rounded-inherit focus-visible:outline-none" href={person.href} /> : null}
    <div aria-hidden="true" className={`pointer-events-none relative h-[60px] w-full shrink-0 overflow-hidden ${cover}`}>
      <PublicProfileImage className="h-full w-full object-cover" src={person.coverUrl} />
    </div>
    <div aria-hidden="true" className="pointer-events-none relative -mt-torch-24 mb-torch-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-ocean text-size-auth-title font-extrabold text-white">
      <PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={initials} src={person.avatarUrl} />
    </div>
    <div className="pointer-events-none relative flex w-full min-w-0 flex-1 flex-col px-torch-14 pb-torch-16">
      <h3 className="line-clamp-2 text-size-ui font-bold leading-torch-1-4 tracking-[-0.1px] text-weldoo-ink [overflow-wrap:anywhere]" title={person.name}>{person.name}</h3>
      <p className="mt-torch-2 line-clamp-2 text-size-caption font-medium leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]" title={person.headline ?? undefined}>{person.headline?.trim() || person.typeLabel}</p>
      {person.location ? <p className="mt-torch-2 line-clamp-2 text-size-caption leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]" title={person.location}>{person.location}</p> : null}
      <div className="pointer-events-auto relative z-torch-raised mt-auto pt-torch-12">
        <ProfileMessageButton canMessage fullWidth recipientName={person.name} recipientProfileId={person.id} />
      </div>
    </div>
    {person.connectionId ? <div className="absolute right-0 top-0 z-torch-raised"><RemoveConnectionButton compact connectionId={person.connectionId} name={person.name} /></div> : null}
  </article>;
}
