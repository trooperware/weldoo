import Link from "next/link";

import { PublicProfileImage } from "@/components/profile/public-profile-image";

type NetworkSidebarProps = {
  className?: string;
  avatarUrl?: string | null;
  displayName?: string | null;
  email?: string | null;
  headline?: string | null;
  isAuthenticated?: boolean;
  location?: string | null;
  onboardingCompleted?: boolean;
  profileType?: string | null;
  publicProfileHref?: string | null;
};

function getProfileTypeLabel(profileType?: string | null) {
  if (profileType === "company") return "Company";
  if (profileType === "training_provider") return "School";
  if (profileType === "professional") return "Professional";
  return "Weldoo Community";
}

function getOwnProfileEditHref(profileType?: string | null) {
  if (profileType === "company") return "/company/edit";
  if (profileType === "training_provider") return "/training-provider/edit";
  return "/profile/edit";
}

export function NetworkSidebar({
  avatarUrl,
  className,
  displayName,
  email,
  headline,
  isAuthenticated = false,
  location,
  onboardingCompleted = true,
  profileType,
  publicProfileHref,
}: NetworkSidebarProps) {
  const ownProfileEditHref = getOwnProfileEditHref(profileType);
  const resolvedDisplayName = displayName?.trim() || email || "Weldoo member";
  const initial = resolvedDisplayName.slice(0, 1).toUpperCase();
  const profileTypeLabel = getProfileTypeLabel(profileType);
  const actionHref = !isAuthenticated ? "/auth/sign-in" : !onboardingCompleted ? "/onboarding" : ownProfileEditHref;

  return (
    <aside aria-label={isAuthenticated ? "Your profile" : "Join Weldoo"} className={className ?? "hidden min-w-0 flex-col gap-torch-12 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:flex"}>
      <section className="overflow-hidden rounded-weldoo-md border border-weldoo-border-light bg-white shadow-weldoo-sm">
        <div className="h-16 bg-torch-gradient-ocean" />
        <div className="px-torch-16 pb-torch-16">
          <div className="relative -mt-torch-20 mb-torch-10 flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full bg-torch-gradient-indigo text-size-auth-title font-bold text-white">
            <PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={isAuthenticated ? initial : "W"} src={isAuthenticated ? avatarUrl : null} />
          </div>
          <h2 className="mb-torch-2 text-size-body font-bold tracking-[-0.01em] text-weldoo-ink [overflow-wrap:anywhere]">
            {isAuthenticated ? <Link prefetch={false} className="hover:text-weldoo-indigo" href={publicProfileHref ?? actionHref}>{resolvedDisplayName}</Link> : "Welcome to Weldoo"}
          </h2>
          <p className="mb-torch-10 text-xs font-normal leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]">
            {isAuthenticated ? headline?.trim() || profileTypeLabel : "Discover welders, companies and training providers."}
          </p>
          {isAuthenticated ? <div className="flex flex-col gap-torch-6 border-t border-weldoo-border-light pt-torch-10 text-xs font-normal text-weldoo-slate">
            <div className="flex items-start gap-torch-6">
              <svg aria-hidden="true" className="h-[13px] w-[13px] shrink-0 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
                <path d="M21 10C21 17 12 23 12 23S3 17 3 10A9 9 0 0 1 21 10Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                <circle cx="12" cy="10" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              </svg>
              <span className="min-w-0 [overflow-wrap:anywhere]">{location?.trim() || "Location not set"}</span>
            </div>
            <div className="flex items-center gap-torch-6">
              <svg aria-hidden="true" className="h-[13px] w-[13px] shrink-0 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
                <path d="M9 7V5C9 3.9 9.9 3 11 3H13C14.1 3 15 3.9 15 5V7M5 7H19V20H5V7Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
              <span>{profileTypeLabel}</span>
            </div>
          </div> : null}
          <Link prefetch={false}
            className="mt-torch-14 flex min-h-11 w-full items-center justify-center rounded-full border-[1.5px] border-weldoo-border bg-white text-size-meta font-semibold tracking-[-0.01em] text-weldoo-slate transition hover:border-weldoo-indigo hover:bg-weldoo-indigo/5 hover:text-weldoo-indigo"
            href={actionHref}
          >
            {!isAuthenticated ? "Sign in" : !onboardingCompleted ? "Complete profile" : "Edit profile"}
          </Link>
        </div>
      </section>
    </aside>
  );
}
