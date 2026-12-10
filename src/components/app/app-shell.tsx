import {FreemiumBanner} from "@/components/plans/freemium";
import { NavigationFeedback } from "./navigation-feedback";
import { MarketplaceNavLink } from "./marketplace-nav-link";
import Link from "next/link";
import type { ReactNode } from "react";

import { DeployInfoBar } from "@/components/app/deploy-info-bar";
import { MainNavigation, MobileBottomNavigation } from "@/components/app/app-shell-nav";
import { MessagesNavLink } from "@/components/app/messages-nav-link";
import { MobileProfileDrawer } from "@/components/app/mobile-profile-drawer";
import { NotificationsPopover } from "@/components/app/notifications-popover";
import { PopoverDismissListener } from "@/components/app/popover-dismiss-listener";
import { WeldooLogo } from "@/components/auth/auth-card";
import { Avatar } from "@/components/ui";
import { getAppShellAuth } from "@/lib/auth/session";
import {
  getNotificationDropdownData,
  type NotificationDropdownData,
} from "@/lib/notifications/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOutAction } from "@/server/actions/auth";

type AppShellProps = {
  auth?: {
    avatarUrl?: string | null;
    displayName?: string | null;
    email?: string | null;
    headline?: string | null;
    location?: string | null;
    profileId?: string | null;
    publicProfileHref?: string | null;
    notificationData?: NotificationDropdownData;
    unreadContactRequestCount?: number;
    unreadMessageCount?: number;
    unreadMessageCountUnavailable?: boolean;
    onboardingCompleted?: boolean;
    profileType?: string | null;
    status?: string | null;
  };
  children: ReactNode;
};

type AppShellAuth = NonNullable<AppShellProps["auth"]>;

const mainNavItems = [
  { label: "Home", href: "/" },
  { label: "Network", href: "/network" },
  { label: "Events", href: "/events" },
  { label: "Jobs", href: "/jobs" },
  { label: "Academy", href: "/academy" },
];

const mobileNavItems = mainNavItems;

function ProfileAvatar({
  avatarInitial,
  avatarUrl,
  className = "",
}: {
  avatarInitial: string;
  avatarUrl?: string | null;
  className?: string;
}) {
  return (
    <Avatar className={className} initials={avatarInitial} src={avatarUrl} />
  );
}

function ProfileMenuItem({
  children,
  href,
  icon,
}: {
  children: ReactNode;
  href: string;
  icon: ReactNode;
}) {
  return (
    <Link
      className="flex w-full items-center gap-torch-10 px-torch-16 py-torch-10 text-left text-size-ui font-medium text-weldoo-ink transition hover:bg-weldoo-bg hover:text-weldoo-indigo focus-visible:bg-weldoo-bg focus-visible:text-weldoo-indigo focus-visible:outline-none"
      href={href}
      role="menuitem"
    >
      {icon}
      {children}
    </Link>
  );
}

function ProfileMenu({
  auth,
  avatarInitial,
  displayName,
  profileHref,
  roleLabel,
}: {
  auth: AppShellAuth;
  avatarInitial: string;
  displayName: string;
  profileHref: string;
  roleLabel: string;
}) {
  const profileTargetHref = auth.publicProfileHref ?? profileHref;

  return (
    <details className="group relative ml-torch-4 hidden torch-wide:block" data-weldoo-popover>
      <summary
        aria-haspopup="menu"
        aria-label="My profile menu"
        className="flex h-[34px] w-[34px] cursor-pointer list-none items-center justify-center rounded-full transition hover:scale-[1.03] hover:shadow-weldoo-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo [&::-webkit-details-marker]:hidden"
        title="My profile"
      >
        <ProfileAvatar
          avatarInitial={avatarInitial}
          avatarUrl={auth.avatarUrl}
          className="h-[34px] w-[34px] rounded-full text-size-meta shadow-torch-cta"
        />
      </summary>
      <div
        aria-label="My profile"
        className="absolute right-0 top-11 z-torch-dropdown w-60 overflow-hidden rounded-torch-cta border border-weldoo-border-light bg-white shadow-weldoo-xl"
        role="menu"
      >
        <div className="flex items-center gap-torch-12 px-torch-16 pb-torch-14 pt-torch-16">
          <ProfileAvatar
            avatarInitial={avatarInitial}
            avatarUrl={auth.avatarUrl}
            className="h-10 w-10 rounded-torch-input text-size-body"
          />
          <div className="min-w-0">
            <div className="truncate text-size-body-long font-bold text-weldoo-ink">
              {displayName}
            </div>
            <div className="mt-torch-2 truncate text-size-badge text-weldoo-muted">
              {roleLabel}
            </div>
          </div>
        </div>
        <div className="h-px bg-weldoo-border-light" />
        <ProfileMenuItem
          href={profileTargetHref}
          icon={
            <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              <circle cx="12" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          }
        >
          My profile
        </ProfileMenuItem>
        <ProfileMenuItem
          href="/settings"
          icon={
            <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          }
        >
          Settings
        </ProfileMenuItem>
        <div className="h-px bg-weldoo-border-light" />
        <form action={signOutAction}>
          <button
            className="flex w-full items-center gap-torch-10 px-torch-16 py-torch-10 text-left text-size-ui font-medium text-weldoo-ink transition hover:bg-weldoo-bg hover:text-weldoo-indigo focus-visible:bg-weldoo-bg focus-visible:text-weldoo-indigo focus-visible:outline-none"
            role="menuitem"
            type="submit"
          >
            <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              <line x1="21" x2="9" y1="12" y2="12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
            Log out
          </button>
        </form>
      </div>
    </details>
  );
}

export async function AppShell({ auth, children }: AppShellProps) {
  // Some existing pages pass only email and role. Resolve their complete shell identity.
  if (auth && !auth.profileId) auth = (await getAppShellAuth()) ?? auth;
  const isSignedIn = Boolean(auth);
  const displayName = auth?.displayName ?? auth?.email?.split("@")[0] ?? "Weldoo member";
  const roleLabel =
    auth?.profileType === "company"
      ? "Company profile"
      : auth?.profileType === "training_provider"
        ? "School"
        : auth?.profileType === "professional"
          ? "Weldoo professional"
          : "Weldoo member";
  const avatarInitial = displayName.slice(0, 1).toUpperCase();
  const unreadMessageCount =
    auth?.unreadMessageCount ?? auth?.unreadContactRequestCount ?? 0;
  const profileHref =
    auth?.profileType === "professional"
      ? "/profile/edit"
      : auth?.profileType === "company"
        ? "/company/edit"
        : auth?.profileType === "training_provider"
          ? "/training-provider/edit"
          : null;
  const showMobileBottomNav = isSignedIn && auth?.onboardingCompleted;
  let notificationData: NotificationDropdownData = auth?.notificationData ?? { items: [], unreadCount: 0 };

  if (isSignedIn && auth?.profileId && !auth.notificationData) {
    try {
      notificationData = await getNotificationDropdownData(
        await createSupabaseServerClient(),
        auth.profileId,
      );
    } catch {
      notificationData = { items: [], unreadCount: 0, unavailable: true };
    }
  }

  return (
    <div className="min-h-screen bg-weldoo-bg text-weldoo-ink">
      <PopoverDismissListener />
      <NavigationFeedback />
      <header className="torch-app-topbar sticky top-0 z-torch-raised border-b border-weldoo-border-light bg-white/[0.96] shadow-torch-sm backdrop-blur-[16px]">
        {/* Not in v29: kept on purpose to show which version is live. */}
        <DeployInfoBar />
        <div className="torch-app-topbar-inner mx-auto grid h-[var(--layout-header-height)] max-w-[var(--layout-header-max-width)] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-torch-12 px-torch-20 torch-wide:px-torch-32 torch-desktop:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] torch-desktop:gap-torch-24">
          <div className="flex min-w-0 items-center">
            <Link aria-label="Weldoo home" className="flex shrink-0 items-center rounded-sm" href="/">
              <WeldooLogo />
            </Link>
          </div>

          <MainNavigation items={process.env.WELDOO_MARKETPLACE_V23_ENABLED === "true" ? [...mainNavItems,{label:"Marketplace",href:"/marketplace"}] : mainNavItems} />

          <div className="col-start-3 flex shrink-0 items-center justify-end gap-torch-4">
            {isSignedIn ? (
              <>
                <MessagesNavLink
                  key={`messages:${auth?.profileId ?? "visitor"}`}
                  initialUnreadCount={unreadMessageCount}
                  initialCountKnown={!auth?.unreadMessageCountUnavailable}
                  profileId={auth?.profileId}
                />
                <NotificationsPopover
                  key={`notifications:${auth?.profileId ?? "visitor"}`}
                  initialData={notificationData}
                  profileId={auth?.profileId}
                />
                {process.env.WELDOO_MARKETPLACE_V23_ENABLED === "true" ? <MarketplaceNavLink/> : null}
                {auth && profileHref ? (
                  <>
                    <MobileProfileDrawer marketplaceEnabled={process.env.WELDOO_MARKETPLACE_V23_ENABLED === "true"}
                      avatarInitial={avatarInitial}
                      avatarUrl={auth.avatarUrl}
                      displayName={displayName}
                      profileHref={auth.publicProfileHref ?? profileHref}
                      profileType={auth.profileType}
                      roleLabel={auth.headline?.trim() || roleLabel}
                      signOutAction={signOutAction}
                    />
                    <ProfileMenu
                      auth={auth}
                      avatarInitial={avatarInitial}
                      displayName={displayName}
                      profileHref={profileHref}
                      roleLabel={auth.headline?.trim() || roleLabel}
                    />
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Link
                  className="inline-flex h-9 items-center justify-center rounded-torch-sm border border-[var(--torch-border)] bg-white px-torch-12 text-sm font-semibold text-torch-slate shadow-weldoo-sm transition hover:border-[var(--torch-indigo)] hover:text-torch-indigo"
                  href="/auth/sign-in"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
        <FreemiumBanner/>
      </header>
      <div data-weldoo-page-content className={showMobileBottomNav ? "pb-[calc(var(--layout-mobile-nav-height)+24px)] torch-wide:pb-0" : undefined}>
        {children}
      </div>
      {showMobileBottomNav ? <MobileBottomNavigation items={mobileNavItems} /> : null}
    </div>
  );
}
