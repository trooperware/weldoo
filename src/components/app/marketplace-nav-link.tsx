"use client";
import { NavigationPending } from "./navigation-pending";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function MarketplaceNavLink() {
  const active = usePathname().startsWith('/marketplace');
  return <Link prefetch={false} href="/marketplace" aria-label="Marketplace" aria-current={active ? 'page' : undefined} className={`weldoo-header-action torch-wide:hidden ${active ? 'torch-marketplace-active' : ''}`}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 9h16M9 12a3 3 0 0 0 6 0M8 5V3h8v2"/></svg><NavigationPending href="/marketplace"/></Link>;
}
