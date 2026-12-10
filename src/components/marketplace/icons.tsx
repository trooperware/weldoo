export function MarketIcon({ name }: {
    name: 'search' | 'grid' | 'list' | 'product';
}) { return <svg aria-hidden="true" width={name === 'product' ? 40 : 15} height={name === 'product' ? 40 : 15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'product' ? 1.5 : 2} strokeLinecap="round" strokeLinejoin="round">{name === 'search' ? <><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></> : name === 'grid' ? <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></> : name === 'list' ? <><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3" cy="6" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="3" cy="18" r="1"/></> : <><circle cx="12" cy="12" r="4"/><path d="m6 6 12 12M18 6 6 18"/><rect x="3" y="3" width="18" height="18" rx="2"/></>}</svg>; }
// Products have no colour of their own, so each company always gets the same one from v29's palette.
const PLACEHOLDER_COLORS = ['#1a4a8a', '#8a1a1a', '#1a5a3a', '#3a1a6a', '#c0392b', '#1a5a6e', '#8a4a1a', '#1a3a5a', '#2a1a5e', '#1e4a2a', '#5a2a1a', '#1a6a3a'];
export function ProductPlaceholder({ name, product }: {
    name: string;
    product?: string;
}) {
    const color = PLACEHOLDER_COLORS[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % PLACEHOLDER_COLORS.length];
    if (product)
        return <div className="mkt-detail-placeholder" role="img" aria-label="No product image" style={{ background: `linear-gradient(135deg,${color},${color}88)` }}><span aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span><strong aria-hidden="true">{product}</strong><small aria-hidden="true">{name}</small></div>;
    return <div className="mkt-card-img-placeholder" role="img" aria-label="No product image" style={{ background: `linear-gradient(135deg,${color}cc,${color}44)` }}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.5"><circle cx="12" cy="12" r="4"/><path d="M6 6l12 12M18 6 6 18"/><rect x="3" y="3" width="18" height="18" rx="2"/></svg><span aria-hidden="true">{name}</span></div>;
}
