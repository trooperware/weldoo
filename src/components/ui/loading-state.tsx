/** Immediate Torch placeholders, also rendered before client hydration. */
export function LoadingState({ label = "Loading" }: { label?: string }) {
  return <div className="torch-loading" role="status" aria-busy="true" aria-label={label}>
    {<div className="torch-skeleton-card" aria-hidden="true"><div className="torch-skeleton-avatar"/><div className="torch-skeleton-copy"><div className="torch-skeleton-line title"/><div className="torch-skeleton-line meta"/></div><div className="torch-skeleton-line"/><div className="torch-skeleton-line title"/></div>}
  </div>;
}
