"use client";
import { usePaginationIntent } from "@/lib/hooks/use-pagination-intent";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { NetworkCard } from "@/components/network/network-card";
import { NetworkFilterDialog } from "@/components/network/network-filter-dialog";
import { NetworkInvitationsSummary } from "@/components/network/network-invitations";
import { LiveSearch } from "@/components/ui/live-search";
import { EmptyState } from "@/components/ui";
import { getNetworkHref } from "@/lib/network/directory-navigation";
import { activeNetworkFilterCount } from "@/lib/network/filters";
import { type NetworkDirectoryFilters, type NetworkDirectoryItem, type NetworkInvitationItem } from "@/lib/network/queries";

type NetworkDirectoryProps = {
  filters: NetworkDirectoryFilters;
  filterIssue?: "invalid" | "unavailable";
  structuredSkillsEnabled?: boolean;
  businessTypesEnabled?: boolean;
  invitations: NetworkInvitationItem[];
  invitationsCount?: number;
  invitationsLoadError?: boolean;
  items: NetworkDirectoryItem[];
  loadError?: boolean;
  page: number;
  totalCount: number;
  totalPages: number;
};

const typeOptions = [
  { value: "all", label: "All" },
  { value: "professional", label: "Professional" },
  { value: "company", label: "Company" },
  { value: "training_provider", label: "School" },
] as const;

function TypePill({ active, children, href }: { active: boolean; children: ReactNode; href: string }) {
  return (
    <Link aria-current={active ? "page" : undefined} className={`torch-filter-chip shrink-0 ${active?"active":""}`} href={href}>
      {children}
    </Link>
  );
}

export function NetworkDirectory({ filters, filterIssue, structuredSkillsEnabled = false, businessTypesEnabled=false, invitations, invitationsCount, invitationsLoadError, items, loadError, page, totalPages, totalCount }: NetworkDirectoryProps) {
  const paginationReady = usePaginationIntent();
  const version=JSON.stringify([filters,page,items,totalPages]);
  const [snapshot,setSnapshot]=useState({version,items,page,totalPages});
  if(snapshot.version!==version)setSnapshot({version,items,page,totalPages});
  const data=snapshot.version===version?snapshot:{version,items,page,totalPages};
  const [pagingError,setPagingError]=useState({version,error:false}),[busy,setBusy]=useState(false);
  const sentinel=useRef<HTMLDivElement>(null),lock=useRef(false);
  const pagingFailed=pagingError.version===version&&pagingError.error;
  useEffect(()=>{
    if(!paginationReady||!sentinel.current||pagingFailed||loadError||filterIssue||data.page>=data.totalPages)return;
    let active=true;const controller=new AbortController();
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void load();},{rootMargin:'300px'});
    observer.observe(sentinel.current);
    async function load(){
      if(lock.current)return;lock.current=true;setBusy(true);
      try{
        const response=await fetch('/api'+getNetworkHref(filters,data.page+1),{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});
        const result=await response.json();
        if(!response.ok||result.status!=='success'||result.page!==data.page+1||!Number.isInteger(result.totalPages)||!Array.isArray(result.items)||result.items.some((item:NetworkDirectoryItem)=>!item?.id||!item?.type||!item?.href))throw Error('Could not load more profiles.');
        if(active)setSnapshot(previous=>previous.version!==version?previous:{version,page:result.page,totalPages:result.totalPages,items:[...new Map([...previous.items,...result.items].map(item=>[item.type+':'+item.id,item])).values()]});
      }catch{if(active)setPagingError({version,error:true});}
      finally{lock.current=false;setBusy(false);}
    }
    return()=>{active=false;controller.abort();observer.disconnect();};
  },[paginationReady,pagingFailed,loadError,filterIssue,data.page,data.totalPages,filters,version]);
  const activeType = filters.type ?? "all";
  const advancedCount = activeNetworkFilterCount(filters);
  const hasFilters = Boolean(filters.query || advancedCount || activeType !== "all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [retrying, startTransition] = useTransition();
  const [previewPending, startPreview] = useTransition();
  const router = useRouter();
  const retry = () => startTransition(() => router.refresh());
  const clearLink = <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo hover:underline" href="/network">Clear filters</Link>;

  return (
    <div className="flex min-w-0 flex-col gap-torch-20 torch-mobile:gap-torch-16">


      <h1 className="sr-only">Network</h1>
      <div className="torch-network-header">
        <nav aria-label="Profile type" className="torch-network-types">
          {typeOptions.map(({ value, label }) => <TypePill active={activeType === value} href={getNetworkHref({ ...filters, type: value })} key={value}>{label}</TypePill>)}
        </nav>
        <button aria-label="Advanced filter" aria-haspopup="dialog" aria-expanded={filtersOpen} className={`torch-network-advanced inline-flex items-center justify-center gap-torch-6 rounded-full border-[1.5px] px-torch-14 py-torch-6 text-size-meta leading-torch-1-4 font-semibold transition duration-torch-base torch-mobile:h-torch-field-m torch-mobile:w-torch-field-m torch-mobile:rounded-torch-md torch-mobile:p-0 torch-mobile:text-size-ui ${filtersOpen || advancedCount > 0 ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-[var(--torch-border-focus)] bg-white text-weldoo-slate hover:border-weldoo-indigo hover:text-weldoo-indigo"}`} onClick={() => setFiltersOpen(!filtersOpen)} type="button">
          <svg aria-hidden="true" className="h-3.5 w-3.5 torch-mobile:h-5 torch-mobile:w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 6h16M8 12h8m-5 6h2" /></svg>
          <span className="torch-mobile:hidden">Advanced filter</span>
          {advancedCount ? <span aria-label={`${advancedCount} active filters`} className="rounded-full bg-white/25 px-torch-6 text-size-badge text-white">{advancedCount}</span> : null}
        </button>
        <LiveSearch className="torch-network-search" label="Search by name or role" placeholder="Search by name or role…"/>
      </div>

      {invitationsLoadError ? (
        <section className="rounded-weldoo-md border border-weldoo-border-light bg-white p-torch-16" role="alert">
          <p className="text-sm text-weldoo-slate">Could not load invitations.</p>
          <button className="mt-torch-4 min-h-11 text-sm font-semibold text-weldoo-indigo disabled:opacity-60" disabled={retrying} onClick={retry} type="button">{retrying ? "Retrying…" : "Retry invitations"}</button>
        </section>
      ) : <NetworkInvitationsSummary invitations={invitations} totalCount={invitationsCount} />}

      {filtersOpen ? <NetworkFilterDialog pending={previewPending} resultCount={totalCount} businessTypesEnabled={businessTypesEnabled} filters={filters} onApply={(draft) => { setFiltersOpen(false); router.push(getNetworkHref(draft), { scroll: false }); }} onPreview={(draft) => startPreview(() => router.replace(getNetworkHref(draft), { scroll: false }))} structuredSkillsEnabled={structuredSkillsEnabled} /> : null}

      {filterIssue ? <EmptyState action={clearLink} description={filterIssue === "invalid" ? "Some filters could not be applied. Review your selection or clear the filters." : "Your selection includes filters that are not available yet. Remove them or clear the filters to continue."} title={filterIssue === "invalid" ? "Review your filters" : "Filters not available yet"} /> : loadError ? (
        <section className="rounded-weldoo-md border border-weldoo-border-light bg-white p-torch-24" role="alert">
          <h2 className="text-base font-bold text-weldoo-ink">Could not load profiles</h2>
          <p className="mt-torch-8 text-sm leading-torch-1-4 text-weldoo-muted">Try again. Your search and filters have been kept.</p>
          <button className="mt-torch-12 min-h-11 rounded-full border border-weldoo-indigo px-torch-20 text-sm font-semibold text-weldoo-indigo disabled:opacity-60" disabled={retrying} onClick={retry} type="button">{retrying ? "Retrying…" : "Retry profiles"}</button>
        </section>
      ) : items.length ? (
        <div className="grid min-w-0 grid-cols-2 gap-torch-10 torch-mobile:px-torch-16 torch-mobile:pb-torch-8 torch-wide:gap-torch-16 torch-desktop:grid-cols-4">{data.items.map((item) => <NetworkCard item={item} key={`${item.type}-${item.id}`} />)}</div>
      ) : (
        <EmptyState action={hasFilters ? clearLink : page > 1 ? <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={getNetworkHref(filters)}>First page</Link> : undefined} description={page > 1 ? "Try the previous page or return to the first page to keep browsing." : hasFilters ? "Try fewer words or remove a filter." : "Profiles will appear here when members complete their professional, company or training provider profile."} title={page > 1 ? "No profiles on this page" : hasFilters ? "No profiles match your search" : "No profiles yet"} />
      )}
      {pagingFailed?<div className="px-torch-16" role="alert"><p className="text-sm text-weldoo-muted">Could not load more profiles.</p><button className="min-h-11 text-sm font-semibold text-weldoo-indigo" type="button" onClick={()=>setPagingError({version,error:false})}>Try again</button></div>:null}
      {!loadError&&!filterIssue&&data.page<data.totalPages?<div className="py-torch-12 text-center text-sm text-weldoo-muted" ref={sentinel} role="status">{busy?'Loading profiles…':''}</div>:null}
    </div>
  );
}
