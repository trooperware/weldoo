"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { Avatar } from "@/components/ui";

type MobileProfileDrawerProps = {
  marketplaceEnabled?:boolean;
  avatarInitial: string;
  avatarUrl?: string | null;
  displayName: string;
  profileHref: string;
  profileType?: string | null;
  roleLabel: string;
  signOutAction: () => Promise<void>;
};

type DrawerLink = {
  href: string;
  icon: ReactNode;
  label: string;
};

function DrawerAvatar({
  avatarInitial,
  avatarUrl,
}: {
  avatarInitial: string;
  avatarUrl?: string | null;
}) {
  return (
    <Avatar
      className="h-8 w-8 text-size-meta"
      initials={avatarInitial}
      src={avatarUrl}
    />
  );
}

function DrawerIcon({ name }: { name: "activity" | "academy" | "briefcase" | "calendar" | "home" | "logout" | "network" | "profile" | "settings" }) {
  const iconClass = "h-[18px] w-[18px] shrink-0 text-weldoo-muted";

  if (name === "activity") {
    return <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>;
  }

  if (name === "home") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <polyline points="9 22 9 12 15 12 15 22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    );
  }

  if (name === "network") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="5" r="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <circle cx="5" cy="19" r="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <circle cx="19" cy="19" r="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <path d="M12 7v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <line x1="9" x2="15" y1="14" y2="14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <path d="M9.5 13.5 6.5 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <path d="M14.5 13.5 17.5 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    );
  }

  if (name === "calendar") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <rect height="18" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="18" x="3" y="4" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="16" x2="16" y1="2" y2="6" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="8" x2="8" y1="2" y2="6" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="3" x2="21" y1="10" y2="10" />
      </svg>
    );
  }

  if (name === "briefcase") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="20" x="2" y="7" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    );
  }

  if (name === "academy") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    );
  }

  if (name === "profile") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <circle cx="12" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    );
  }

  if (name === "logout") {
    return (
      <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="21" x2="9" y1="12" y2="12" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className={iconClass} fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function DrawerItem({
  children,
  href,
  icon,
  onClick,
}: DrawerLink & { children: ReactNode; onClick: () => void }) {
  return (
    <Link
      className="flex w-full items-center gap-torch-12 px-torch-20 py-torch-14 text-left text-size-body-long font-medium text-weldoo-ink transition hover:bg-weldoo-bg hover:text-weldoo-indigo focus-visible:bg-weldoo-bg focus-visible:text-weldoo-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-weldoo-indigo"
      href={href}
      onClick={onClick}
    >
      {icon}
      {children}
    </Link>
  );
}

export function MobileProfileDrawer({
  marketplaceEnabled=false,
  avatarInitial,
  avatarUrl,
  displayName,
  profileHref,
  roleLabel,
  signOutAction,
}: MobileProfileDrawerProps) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const closeTimeoutRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const dialogId = useId();
  const links: DrawerLink[] = [
    { href: profileHref, icon: <DrawerIcon name="profile" />, label: "My profile" },
    ...(marketplaceEnabled ? [{href:"/marketplace",icon:<DrawerIcon name="briefcase" />,label:"Marketplace"}] : []),
    { href: "/settings", icon: <DrawerIcon name="settings" />, label: "Settings" },
  ];

  const clearCloseTimeout = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const openDrawer = useCallback(() => {
    clearCloseTimeout();
    setRendered(true);
    window.requestAnimationFrame(() => setVisible(true));
  }, [clearCloseTimeout]);

  const closeDrawer = useCallback(() => {
    setVisible(false);
    clearCloseTimeout();
    closeTimeoutRef.current = window.setTimeout(() => {
      dialogRef.current?.close();
      if (triggerRef.current?.getClientRects().length) triggerRef.current.focus();
      setRendered(false);
      closeTimeoutRef.current = null;
    }, 280);
  }, [clearCloseTimeout]);

  useEffect(() => {
    return () => clearCloseTimeout();
  }, [clearCloseTimeout]);

  useEffect(() => {
    if (!rendered) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const dialog = dialogRef.current;
    const desktopQuery = window.matchMedia("(min-width: 761px)");
    document.body.style.overflow = "hidden";
    dialog?.showModal();

    function handleBreakpointChange(event: MediaQueryListEvent) {
      if (event.matches) closeDrawer();
    }

    desktopQuery.addEventListener("change", handleBreakpointChange);

    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      desktopQuery.removeEventListener("change", handleBreakpointChange);
    };
  }, [closeDrawer, rendered]);

  const drawer = rendered ? createPortal(
      <dialog
        aria-labelledby={titleId}
        aria-modal="true"
        className={`fixed inset-y-0 left-auto right-0 m-0 flex h-dvh max-h-none w-[min(300px,85vw)] max-w-none transform flex-col border-0 bg-white p-0 text-weldoo-ink shadow-torch-md transition-transform duration-[280ms] ease-[cubic-bezier(.22,1,.36,1)] backdrop:bg-[var(--torch-scrim)] motion-reduce:transition-none ${
          visible ? "translate-x-0" : "translate-x-full"
        }`}
        id={dialogId}
        onCancel={(event) => {
          event.preventDefault();
          closeDrawer();
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
            closeDrawer();
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const items = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')].filter((item) => item.tabIndex >= 0 && item.getClientRects().length > 0);
          const first = items[0];
          const last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        ref={dialogRef}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-weldoo-border-light px-torch-20 pb-torch-16 pt-[max(20px,env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-torch-12">
            <DrawerAvatar avatarInitial={avatarInitial} avatarUrl={avatarUrl} />
            <div className="min-w-0">
              <div className="truncate text-size-body-long font-bold text-weldoo-ink" id={titleId}>
                {displayName}
              </div>
              <div className="mt-torch-2 truncate text-size-badge font-medium text-weldoo-muted">
                {roleLabel}
              </div>
            </div>
          </div>
          <button
            aria-label="Close profile menu"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-weldoo-bg text-weldoo-muted transition hover:bg-weldoo-bg-strong hover:text-weldoo-indigo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo"
            onClick={closeDrawer}
            type="button"
          >
            <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
              <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="18" x2="6" y1="6" y2="18" />
              <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="6" x2="18" y1="6" y2="18" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-torch-8 pb-[max(8px,env(safe-area-inset-bottom))]">
          {links.map((item) => (
            <div key={item.label}>
              <DrawerItem href={item.href} icon={item.icon} label={item.label} onClick={closeDrawer}>
                {item.label}
              </DrawerItem>
            </div>
          ))}
          <div className="my-torch-8 h-px bg-weldoo-border-light" />
          <form action={signOutAction}>
            <button
              className="flex w-full items-center gap-torch-12 px-torch-20 py-torch-14 text-left text-size-body-long font-medium text-weldoo-ink transition hover:bg-weldoo-bg hover:text-weldoo-indigo focus-visible:bg-weldoo-bg focus-visible:text-weldoo-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-weldoo-indigo"
              type="submit"
            >
              <DrawerIcon name="logout" />
              Log out
            </button>
          </form>
        </div>
      </dialog>,
    document.body,
  ) : null;

  return (
    <div className="torch-wide:hidden">
      <button
        aria-expanded={rendered}
        aria-controls={rendered ? dialogId : undefined}
        aria-haspopup="dialog"
        aria-label="My profile menu"
        className="flex h-[34px] w-[34px] items-center justify-center rounded-full transition hover:scale-[1.03] hover:shadow-weldoo-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo"
        onClick={openDrawer}
        ref={triggerRef}
        title="My profile"
        type="button"
      >
        <DrawerAvatar avatarInitial={avatarInitial} avatarUrl={avatarUrl} />
      </button>
      {drawer}
    </div>
  );
}
