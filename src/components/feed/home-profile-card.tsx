import Link from "next/link";
import { Avatar } from "@/components/ui";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import type { getAppShellIdentity } from "@/lib/auth/session";
import type { getHomeProfileIdentity } from "@/lib/home/profile-card";

type Auth = Awaited<ReturnType<typeof getAppShellIdentity>>;
type Identity = Awaited<ReturnType<typeof getHomeProfileIdentity>> | null;
export function HomeProfileCard({ auth: appShellAuth, identity, profileActionHref, profileTypeLabel }: { auth: Auth; identity: Identity; profileActionHref: string; profileTypeLabel: string }) {
  const cardName = identity?.name?.trim() || appShellAuth?.displayName?.trim() || "Weldoo member";
  const profileSummary = appShellAuth?.headline?.trim() || profileTypeLabel;
  const location = identity?.location?.trim() || appShellAuth?.location?.trim() || "Location not set";
  const cardActionHref = appShellAuth?.onboardingCompleted
    ? identity?.href ?? appShellAuth.publicProfileHref ?? profileActionHref
    : profileActionHref;
  return (
          <aside aria-label="Your profile" className="hidden min-w-0 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:block">
            <section className="overflow-hidden rounded-weldoo-md border border-weldoo-border-light bg-white shadow-weldoo-sm transition-shadow hover:shadow-weldoo-md">
              <div className="h-16 overflow-hidden bg-torch-gradient-ocean"><PublicProfileImage className="h-full w-full object-cover" src={identity?.cover} style={{ objectPosition: `${identity?.coverPosition?.x ?? 50}% ${identity?.coverPosition?.y ?? 50}%` }}/></div>
              <div className="px-torch-16 pb-torch-16">
                <Avatar
                  className="relative z-torch-raised -mt-torch-20 mb-torch-10 h-[72px] w-[72px] text-size-auth-title shadow-none!"
                  initials={cardName.slice(0, 1).toUpperCase()}
                  src={identity?.avatar ?? appShellAuth?.avatarUrl}
                />
                {identity?.currentStatus ? (
                  <div className="mb-torch-6">
                    <span className={`inline-flex items-center gap-torch-4 rounded-full px-torch-10 py-torch-2 text-size-badge font-bold uppercase leading-torch-1-4 tracking-[0.04em] ${identity.currentStatus === "open_to_work" ? "bg-[var(--torch-success-bg)] text-torch-success" : "bg-[var(--torch-indigo-wash)] text-torch-indigo"}`}>
                      {identity.currentStatus === "open_to_work" ? "Open to work" : "Hiring"}
                    </span>
                  </div>
                ) : null}
                <h2 className="mb-torch-2 text-size-body font-bold tracking-[-0.01em] text-weldoo-ink [overflow-wrap:anywhere]">
                  {appShellAuth ? (
                    <Link prefetch={false} className="rounded-sm transition-colors hover:text-weldoo-indigo" href={identity?.href ?? appShellAuth.publicProfileHref ?? profileActionHref}>
                      {cardName}
                    </Link>
                  ) : "Welcome to Weldoo"}
                </h2>
                <p className="mb-torch-10 text-xs font-normal leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]">
                  {appShellAuth ? profileSummary : "Connect with welders, inspectors and industry teams."}
                </p>
                {appShellAuth ? (
                  <div className="flex flex-col gap-torch-6 border-t border-weldoo-border-light pt-torch-10 text-xs font-normal text-weldoo-slate">
                    <div className="flex items-start gap-torch-6">
                      <svg aria-hidden="true" className="mt-torch-2 h-[13px] w-[13px] shrink-0 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
                        <path d="M21 10C21 17 12 23 12 23S3 17 3 10A9 9 0 0 1 21 10Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                        <circle cx="12" cy="10" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                      </svg>
                      <span className="min-w-0 [overflow-wrap:anywhere]">{location}</span>
                    </div>
                    <div className="flex items-center gap-torch-6">
                      <svg aria-hidden="true" className="h-[13px] w-[13px] shrink-0 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
                        <path d="M9 7V5C9 3.9 9.9 3 11 3H13C14.1 3 15 3.9 15 5V7M5 7H19V20H5V7Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                      </svg>
                      <span>{profileTypeLabel}</span>
                    </div>
                  </div>
                ) : null}
                <Link prefetch={false}
                  className="mt-torch-14 flex h-9 w-full items-center justify-center rounded-full border-[1.5px] border-weldoo-border bg-white text-size-meta font-semibold tracking-[-0.01em] text-weldoo-slate transition hover:border-weldoo-indigo hover:bg-weldoo-indigo/5 hover:text-weldoo-indigo"
                  href={cardActionHref}
                >
                  {!appShellAuth ? "Sign in" : !appShellAuth.onboardingCompleted ? "Complete profile" : "Edit profile"}
                </Link>
              </div>
            </section>
          </aside>
  );
}
