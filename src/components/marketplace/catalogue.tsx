'use client';
/* eslint-disable @next/next/no-img-element -- Private authenticated assets must bypass public image optimization. */
import Link from 'next/link';
import { MobileCreateLink } from '@/components/ui/mobile-controls';
import { SearchField } from '@/components/ui/search-field';
import { MarketIcon, ProductPlaceholder } from './icons';
import { FilterSheet } from '@/components/ui/filter-sheet';
import { Checkbox, Radio } from '@/components/ui/choice';
import { useMobile } from '@/components/ui/use-mobile';
import { useState } from 'react';
import { MARKETPLACE_CATEGORIES, MARKETPLACE_FILTERS } from '@/lib/marketplace/taxonomy';
import { assetUrl, matchesTechnicalFilters, type Product } from '@/lib/marketplace/model';
import { MarketDialog } from './dialog';
export function Catalogue({ products, actor, company, initialMine = false, notice = '' }: {
    products: Product[];
    actor: string;
    company: boolean;
    initialMine?: boolean;
    notice?: string;
}) {
    const mobile=useMobile(),[subcategoriesOpen,setSubcategoriesOpen]=useState(false);
    const [mine, setMine] = useState(company && initialMine), [category, setCategory] = useState(''), [subcategory, setSubcategory] = useState(''), [query, setQuery] = useState(''), [list, setList] = useState(false), [advanced, setAdvanced] = useState(false), [filters, setFilters] = useState<Record<string, string[]>>({}), [draft, setDraft] = useState<Record<string, string[]>>({});
    const pool = products.filter(p => mine ? p.owner_id === actor : p.status === 'published');
    const categoryProducts = pool.filter(p => (!category || p.category === category) && (!subcategory || p.subcategory === subcategory));
    const brands = new Map<string, string>();
    for (const product of categoryProducts) {
        const label = product.brand.trim();
        if (label && !brands.has(label.toLowerCase())) brands.set(label.toLowerCase(), label);
    }
    const brandLabels = Array.from(brands.values()).sort((a, b) => a.localeCompare(b));
    const groups = [...(brandLabels.length ? [{ key: 'brand', label: 'Brand', items: brandLabels }] : []), ...(MARKETPLACE_FILTERS[subcategory] ?? [])];
    const activeFilters = mobile && advanced ? draft : filters;
    const visible = categoryProducts.filter(p =>
        (!activeFilters.brand?.length || activeFilters.brand.some(brand => brand.toLowerCase() === p.brand.trim().toLowerCase())) &&
        [p.name, p.company, p.brand, ...p.specs.flat()].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
        matchesTechnicalFilters(p, activeFilters)
    );
    function selectCategory(id: string) { setCategory(!mobile&&id === category ? '' : id); setSubcategory(''); setFilters({});if(mobile)setSubcategoriesOpen(true); }
    return <main className="mkt-wrap">{company && <MobileCreateLink label="Create product" href="/marketplace/create"/>}<h1 className="sr-only">Marketplace</h1>{notice && <p className="mk-notice" role="status">{notice}</p>}<div className="mkt-layout"><aside className="mkt-sidebar"><div className="mkt-sidebar-card">{company && <div className="mkt-switch-pad"><div className="mkt-view-toggle">{[false, true].map(value => <button key={String(value)} className={`mkt-vt-btn ${mine === value ? 'active' : ''}`} onClick={() => { setMine(value); setCategory(''); setSubcategory(''); setFilters({});if(mobile)setSubcategoriesOpen(true); }}>{value ? 'My products' : 'All products'}</button>)}</div></div>}
 <button className={`mkt-cat-btn ${!category ? 'active' : ''}`} onClick={() => { setCategory(''); setSubcategory(''); setFilters({});if(mobile)setSubcategoriesOpen(true); }}>{mine ? 'My products' : 'All products'}<span className="mkt-cat-count">{pool.length}</span></button>
 {MARKETPLACE_CATEGORIES.filter(c => pool.some(p => p.category === c.id)).map(c => <div key={c.id}><button className={`mkt-cat-btn ${category === c.id ? 'active' : ''}`} onClick={() => selectCategory(c.id)}>{c.label}<span aria-hidden="true" className="mkt-category-chevron hidden">⌄</span><span className="mkt-cat-count">{pool.filter(p => p.category === c.id).length}</span></button>{!mobile && category === c.id && <div className="mkt-subcat-list">{[...new Set(pool.filter(p => p.category === c.id).map(p => p.subcategory))].map(s => <button key={s} className={`mkt-subcat-btn ${s === subcategory ? 'active' : ''}`} onClick={() => { setSubcategory(s === subcategory ? '' : s); setFilters({}); }}>{s}</button>)}</div>}</div>)}</div></aside>
 <section className="mkt-main"><div className="mkt-toolbar"><div className="mkt-search"><SearchField aria-label="Search products, companies" placeholder="Search products, companies..." value={query} onChange={e => setQuery(e.target.value)}/></div>{groups.length > 0 && <button className="mk-filter" onClick={() => { setDraft(filters); setAdvanced(true); }}>Advanced filter</button>}<span className="mkt-count" role="status">{visible.length} result{visible.length !== 1 ? 's' : ''}</span><div className="mk-toolbar-actions"><button aria-label="Card view" aria-pressed={!list} className={`mkt-view-btn ${!list ? 'active' : ''}`} onClick={() => setList(false)}><MarketIcon name="grid"/></button><button aria-label="List view" aria-pressed={list} className={`mkt-view-btn ${list ? 'active' : ''}`} onClick={() => setList(true)}><MarketIcon name="list"/></button>{company && <Link prefetch={false} className="mk-create torch-mobile:hidden" href="/marketplace/create">＋ Create product</Link>}</div></div>
 <div className={`mkt-grid ${list ? 'list-view' : ''}`}>{visible.map(p => <Link prefetch={false} className="mkt-card" href={`/marketplace/${p.id}`} key={p.id}><div className="mkt-card-img">{p.images[0] ? <img src={assetUrl(p.images[0])} alt={p.name}/> : <ProductPlaceholder/>}<div className="mkt-card-badges">{p.isNew && <span className="mkt-badge mkt-badge-new">New</span>}{p.isSpecialOffer && <span className="mkt-badge mkt-badge-offer">Special offer</span>}</div></div><div className="mkt-card-body"><h2 className="mkt-card-name">{p.name}{p.status === 'draft' && <small> · Draft</small>}</h2><p className="mkt-card-company">{p.company}</p><p className="mkt-card-cat">{MARKETPLACE_CATEGORIES.find(c => c.id === p.category)?.label}</p><p className="mkt-card-subcat">{p.subcategory}</p></div></Link>)}{!visible.length && <div className="mk-empty">{mine && !pool.length ? <><h2>No products yet</h2><p>Create your first product listing to get started</p><Link prefetch={false} className="mk-create torch-mobile:hidden" href="/marketplace/create">＋ Create product</Link></> : 'No products found matching your search.'}</div>}</div></section></div>
 <FilterSheet title={MARKETPLACE_CATEGORIES.find(c=>c.id===category)?.label??'Subcategories'} open={subcategoriesOpen} onClose={()=>setSubcategoriesOpen(false)} reset={<button type="button" onClick={()=>{setSubcategory('');setFilters({});}}>Reset</button>} resultCount={visible.length}><div role="group" aria-label="Subcategories">{[...new Set(pool.filter(p=>p.category===category).map(p=>p.subcategory))].map(s=><Radio sheet key={s} name="product-subcategory" checked={subcategory===s} label={s} onChange={()=>{setSubcategory(s);setFilters({});}}/>)}</div></FilterSheet>
 {advanced && mobile ? <FilterSheet title="Advanced filter" open onClose={()=>{setFilters(draft);setAdvanced(false);}} reset={<button type="button" onClick={()=>setDraft({})}>Reset</button>} resultCount={visible.length}><div className="torch-market-filter-groups">{groups.map(g=><fieldset key={g.key}><legend>{g.label}</legend>{g.items.map(item=><Checkbox sheet key={item} label={item} checked={draft[g.key]?.includes(item)??false} onChange={e=>setDraft({...draft,[g.key]:e.target.checked?[...(draft[g.key]??[]),item]:(draft[g.key]??[]).filter(v=>v!==item)})}/>)}</fieldset>)}</div></FilterSheet>:advanced && <MarketDialog title="Advanced filter" onClose={() => setAdvanced(false)}><div className="mk-filter-body">{groups.map(g => <fieldset key={g.key}><legend>{g.label}{draft[g.key]?.length ? ` (${draft[g.key].length})` : ''}</legend><div className="mk-check-grid">{g.items.map(item => <label key={item}><input type="checkbox" checked={draft[g.key]?.includes(item) ?? false} onChange={e => setDraft({ ...draft, [g.key]: e.target.checked ? [...(draft[g.key] ?? []), item] : (draft[g.key] ?? []).filter(v => v !== item) })}/>{item}</label>)}</div></fieldset>)}</div><footer><button className="mk-link" onClick={() => setDraft({})}>Clear all filters</button><button className="cpf-btn-publish" onClick={() => { setFilters(draft); setAdvanced(false); }}>Apply{Object.values(draft).flat().length ? ` (${Object.values(draft).flat().length} active)` : ''}</button></footer></MarketDialog>}
 </main>;
}
