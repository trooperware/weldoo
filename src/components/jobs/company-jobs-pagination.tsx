import Link from "next/link";
export function CompanyJobsPagination({page, hasMore, href}: {page: number; hasMore: boolean; href: (page: number) => string}) {
  if (page === 1 && !hasMore) return null;
  const cls = "inline-flex min-h-11 items-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-sm font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5";
  return <nav aria-label="Management pages" className="mt-torch-20 flex flex-wrap items-center justify-between gap-torch-12">
    {page > 1 ? <Link className={cls} href={href(page - 1)} prefetch={false}>Previous</Link> : <span />}
    <span className="text-xs text-weldoo-muted">Page {page}</span>
    {hasMore && page < 9999 ? <Link className={cls} href={href(page + 1)} prefetch={false}>Next</Link> : <span />}
    {page > 1 ? <Link className={cls} href={href(1)} prefetch={false}>First page</Link> : null}
  </nav>;
}
