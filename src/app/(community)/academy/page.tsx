import {requestZone} from '@/lib/time/request-zone';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import type { Metadata } from "next";
import Link from "next/link";
import { AcademyListing } from "@/components/academy/academy-listing";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { getAppShellIdentity } from "@/lib/auth/session";
import { getAcademyHref, getAcademyListing, parseAcademyFilters } from "@/lib/academy/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { description: "Discover welding courses, webinars and workshops.", title: "Academy | Weldoo" };
type AcademyPageProps = {searchParams: Promise<Record<string,string|string[]|undefined>>};
export default async function AcademyPage({searchParams}:AcademyPageProps) {
  const zone=await requestZone();
  const params=await searchParams;
  const filters=parseAcademyFilters(params),supabase=await createSupabaseServerClient();
  const [auth,listing]=await Promise.all([getAppShellIdentity(),getAcademyListing(supabase,filters,zone).catch(()=>null)]);
  return <><main className="torch-page-grid">
    <NetworkSidebar className="hidden min-w-0 flex-col gap-torch-12 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:flex" avatarUrl={auth?.avatarUrl} displayName={auth?.displayName} email={auth?.email} headline={auth?.headline} isAuthenticated={Boolean(auth?.profileId)} location={auth?.location} onboardingCompleted={auth?.onboardingCompleted} profileType={auth?.profileType} publicProfileHref={auth?.publicProfileHref}/>
    <div className="min-w-0">{academyCatalogEnabled()&&params.coursePublished==='1'?<p role="status" className="mb-torch-12 rounded-xl bg-green-50 p-torch-12 text-sm text-green-800">✓ Course published</p>:null}{listing ? <AcademyListing key={zone} filters={filters} items={listing.items} totalCount={listing.totalCount} page={listing.page} paginated={listing.paginated} canCreate={(auth?.profileType === "training_provider" || academyCatalogEnabled() && auth?.profileType === "company") && auth?.status === "active" && Boolean(auth.onboardingCompleted)}/> : <section className="mx-torch-8 min-w-0 rounded-2xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-lg font-bold text-weldoo-ink">Academy</h1><p role="alert" className="mt-torch-12 text-sm text-weldoo-muted">Courses could not load. Please try again.</p><Link className="mt-torch-12 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={getAcademyHref(filters)}>Retry</Link></section>}</div>
  </main></>;
}
