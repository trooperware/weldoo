"use client";

import Link from "next/link";
import { NavigationPending } from "./navigation-pending";
import { usePathname } from "next/navigation";

type MainNavItem = {
  href: string;
  label: string;
};

type MainNavigationProps = {
  items: MainNavItem[];
};

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  if(href === "/academy" && (pathname === "/training-provider/academy" || pathname.startsWith("/training-provider/academy/"))) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavIcon({ className = "h-4 w-4", label }: { className?: string; label: string }) {
  const pathClass = "stroke-current";

  if(label === "Marketplace") return <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 9h16M9 12a3 3 0 0 0 6 0M8 5V3h8v2"/></svg>;
  if (label === "Home") {
    return (
      <svg
        aria-hidden="true"
        className={className}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <path className={pathClass} d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline className={pathClass} points="9 22 9 12 15 12 15 22" />
      </svg>
    );
  }

  if (label === "Network") {
    return (
      <svg
        aria-hidden="true"
        className={className}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <path className={pathClass} d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle className={pathClass} cx="9" cy="7" r="4" />
        <path className={pathClass} d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  if (label === "Events") {
    return (
      <svg
        aria-hidden="true"
        className={className}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <rect className={pathClass} height="18" rx="2" width="18" x="3" y="4" />
        <line className={pathClass} x1="16" x2="16" y1="2" y2="6" />
        <line className={pathClass} x1="8" x2="8" y1="2" y2="6" />
        <line className={pathClass} x1="3" x2="21" y1="10" y2="10" />
      </svg>
    );
  }

  if (label === "Jobs") {
    return (
      <svg
        aria-hidden="true"
        className={className}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <rect className={pathClass} height="14" rx="2" width="20" x="2" y="7" />
        <path className={pathClass} d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path className={pathClass} d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path className={pathClass} d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  );
}

export function MainNavigation({ items }: MainNavigationProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="hidden min-w-0 overflow-x-auto torch-wide:block">
      <ul className="flex min-w-max items-center justify-center gap-torch-2 p-torch-4">
        {items.map((item) => {
          const active = isActivePath(pathname, item.href);

          return (
            <li key={item.label}>
              <Link prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`has-[[data-navigation-pending]]:bg-[var(--torch-indigo-wash)] has-[[data-navigation-pending]]:text-weldoo-indigo inline-flex items-center gap-torch-6 whitespace-nowrap rounded-full px-torch-10 py-torch-8 text-size-ui leading-torch-1-4 tracking-[-0.01em] transition-[color,background-color] duration-torch-base torch-desktop:px-torch-16 ${
                  active
                    ? "bg-[var(--torch-indigo-wash)] font-semibold text-weldoo-indigo"
                    : "font-medium text-weldoo-ink hover:bg-weldoo-bg-strong"
                }`}
                href={item.href}
              >
                <NavigationPending href={item.href}/><NavIcon label={item.label} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileBottomNavigation({ items }: MainNavigationProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-torch-tabbar flex h-[var(--layout-mobile-nav-height)] items-start justify-around border-t border-weldoo-border bg-white torch-wide:hidden"
      style={{ padding: "4px 6px env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="grid w-full grid-cols-5">
        {items.map((item) => {
          const active = isActivePath(pathname, item.href);

          return (
            <li key={item.label} className="min-w-0">
              <Link prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`has-[[data-navigation-pending]]:text-weldoo-indigo flex h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-torch-4 rounded-md text-size-badge font-semibold leading-none transition focus-visible:outline-offset-[-3px] ${
                  active ? "text-weldoo-indigo [&_svg]:fill-[var(--torch-indigo-tint)]" : "text-torch-muted hover:text-weldoo-indigo"
                }`}
                href={item.href}
              >
                <NavIcon className="h-6 w-6 shrink-0" label={item.label} />
                <span className="truncate leading-none">{item.label}</span>
                <NavigationPending href={item.href}/>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
