'use client';
/* eslint-disable @next/next/no-img-element -- Private authenticated assets must bypass public image optimization. */
import Link from 'next/link';
import { MobileCreateLink } from '@/components/ui/mobile-controls';
import { SearchField } from '@/components/ui/search-field';
import { MarketIcon, ProductPlaceholder } from './icons';
import { FilterSheet } from '@/components/ui/filter-sheet';
import { Checkbox } from '@/components/ui/choice';
import { useMobile } from '@/components/ui/use-mobile';
import { Fragment, useState } from 'react';
import { MARKETPLACE_CATEGORIES, MARKETPLACE_FILTERS } from '@/lib/marketplace/taxonomy';
import { assetUrl, matchesTechnicalFilters, type Product } from '@/lib/marketplace/model';
import { AdvancedFilterButton } from "@/components/ui/advanced-filter-button";
import { MarketDialog } from './dialog';
export function Catalogue({ products, actor, company, initialMine = false, notice = '' }: {
    products: Product[];
    actor: string;
    company: boolean;
    initialMine?: boolean;
    notice?: string;
}) {
    const mobile=useMobile();
    const [categorySheet, setCategorySheet] = useState(false);
    const [mine, setMine] = useState(company && initialMine), [category, setCategory] = useState<string | null>(null), [subcategory, setSubcategory] = useState<string | null>(null), [query, setQuery] = useState(''), [list, setList] = useState(false), [advanced, setAdvanced] = useState(false), [filters, setFilters] = useState<Record<string, string[]>>({}), [draft, setDraft] = useState<Record<string, string[]>>({});
    const pool = products.filter(p => mine ? p.owner_id === actor : p.status === 'published');
    const categoryProducts = pool.filter(p => (!category || p.category === category) && (!subcategory || p.subcategory === subcategory));
    const brands = new Map<string, string>();
    for (const product of categoryProducts) {
        const label = product.brand.trim();
        if (label && !brands.has(label.toLowerCase())) brands.set(label.toLowerCase(), label);
    }
    for (const label of filters.brand ?? []) brands.set(label.toLowerCase(),label);
    const brandLabels = Array.from(brands.values()).sort((a, b) => a.localeCompare(b));
    const technicalGroups = new Map<string, {key:string;label:string;items:string[]}>();
    for (const [name, definitions] of Object.entries(MARKETPLACE_FILTERS)) {
        for (const group of definitions) {
            if (name !== subcategory && !filters[group.key]?.length) continue;
            const items = [...new Set([...(technicalGroups.get(group.key)?.items ?? []), ...group.items])];
            technicalGroups.set(group.key, {...group,items});
        }
    }
    const groups = [...(brandLabels.length ? [{key:'brand',label:'Brand',items:brandLabels}] : []), ...technicalGroups.values()];
    const activeFilters = mobile && advanced ? draft : filters;
    const visible = categoryProducts.filter(p =>
        (!activeFilters.brand?.length || activeFilters.brand.some(brand => brand.toLowerCase() === p.brand.trim().toLowerCase())) &&
        [p.name, p.company, p.brand, ...p.specs.flat()].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
        matchesTechnicalFilters(p, activeFilters)
    );
    const selectedCount = Object.values(filters).flat().length;
    const advancedGroups = groups.map(group => <fieldset className="torch-advanced-group" key={group.key}>
        <legend className="text-size-body font-bold">{group.label}</legend>
        <div className="grid torch-wide:grid-cols-2">{group.items.map(item => <Checkbox sheet key={item} label={item} checked={draft[group.key]?.includes(item) ?? false} onChange={event => {
            const checked = event.target.checked;
            setDraft(previous => {
                const values = previous[group.key] ?? [];
                return {...previous,[group.key]:checked ? [...values,item] : values.filter(value => value !== item)};
            });
        }}/>)}</div>
    </fieldset>);
    function selectCategory(value: string | null) {
        // On small screens the subcategories open in a sheet.
        if (mobile && value) {
            setCategorySheet(true);
            if (value === category) return;
        }
        setCategory(value === category ? null : value);
        setSubcategory(null);
        setFilters({});
    }
    function chooseSubcategory(value: string | null) {
        setSubcategory(value);
        setFilters({});
    }
    const sheetCategory = MARKETPLACE_CATEGORIES.find(c => c.id === category);
    return <main className="mkt-wrap">{company && <MobileCreateLink label="Create product" href="/marketplace/create"/>}<h1 className="sr-only">Marketplace</h1>{notice && <p className="mk-notice" role="status">{notice}</p>}<div className="mkt-layout"><aside className="mkt-sidebar"><div className="mkt-sidebar-card">{company && <div className="mkt-switch-pad"><div className="mkt-view-toggle">{[false, true].map(value => <button key={String(value)} className={`mkt-vt-btn ${mine === value ? 'active' : ''}`} onClick={() => { setMine(value); setCategory(null); setSubcategory(null); setFilters({}); setQuery(''); }}>{value ? 'My products' : 'All products'}</button>)}</div></div>}
 <button type="button" aria-pressed={!category} className={`mkt-cat-btn ${!category ? 'active' : ''}`} onClick={() => selectCategory(null)}>{mine ? 'My products' : 'All products'}<span className="mkt-cat-count">{pool.length}</span></button>
 {MARKETPLACE_CATEGORIES.filter(c => pool.some(p => p.category === c.id)).map(c => {
   const inCategory = pool.filter(p => p.category === c.id);
   return <Fragment key={c.id}>
     <button type="button" aria-pressed={category === c.id} className={`mkt-cat-btn ${category === c.id ? 'active' : ''}`} onClick={() => selectCategory(c.id)}>{mobile && category === c.id && subcategory ? subcategory : c.label}<span className="mkt-cat-count">{inCategory.length}</span><svg aria-hidden="true" className="mkt-category-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
     {category === c.id && <div className="mkt-subcat-list">{[...new Set(inCategory.map(p => p.subcategory))].map(value => <button type="button" key={value} aria-pressed={subcategory === value} className={`mkt-subcat-btn ${subcategory === value ? 'active' : ''}`} onClick={() => chooseSubcategory(value === subcategory ? null : value)}>{value}</button>)}</div>}
   </Fragment>;
 })}
 </div></aside>
 <section className="mkt-main"><div className="mkt-toolbar"><div className="mkt-search"><SearchField aria-label="Search products, companies" placeholder="Search products, companies..." value={query} onChange={e => setQuery(e.target.value)}/></div>{subcategory && groups.length > 0 && <AdvancedFilterButton className="mkt-advanced" count={selectedCount} open={advanced} onClick={()=>{setDraft(filters);setAdvanced(true);}}/>}<span className="mkt-count" role="status">{visible.length} result{visible.length !== 1 ? 's' : ''}</span><div className="mk-toolbar-actions"><button aria-label="Card view" aria-pressed={!list} className={`mkt-view-btn ${!list ? 'active' : ''}`} onClick={() => setList(false)}><MarketIcon name="grid"/></button><button aria-label="List view" aria-pressed={list} className={`mkt-view-btn ${list ? 'active' : ''}`} onClick={() => setList(true)}><MarketIcon name="list"/></button>{company && <Link prefetch={false} className="mk-create torch-mobile:hidden" href="/marketplace/create">＋ Create product</Link>}</div></div>
 <div className={`mkt-grid ${list ? 'list-view' : ''}`}>{visible.map(p => <Link prefetch={false} className="mkt-card" href={`/marketplace/${p.id}`} key={p.id}><div className="mkt-card-img">{p.images[0] ? <img src={assetUrl(p.images[0])} alt={p.name}/> : <ProductPlaceholder name={p.company}/>}<div className="mkt-card-badges">{p.isNew && <span className="mkt-badge mkt-badge-new">New</span>}{p.isSpecialOffer && <span className="mkt-badge mkt-badge-offer">Special offer</span>}</div></div><div className="mkt-card-body"><h2 className="mkt-card-name">{p.name}{p.status === 'draft' && <small> · Draft</small>}</h2><p className="mkt-card-company">{p.company}</p><p className="mkt-card-cat">{MARKETPLACE_CATEGORIES.find(c => c.id === p.category)?.label}</p><p className="mkt-card-subcat">{p.subcategory}</p></div></Link>)}{!visible.length && <div className="mk-empty">{mine && !pool.length ? <><h2>No products yet</h2><p>Create your first product listing to get started</p><Link prefetch={false} className="mk-create torch-mobile:hidden" href="/marketplace/create">＋ Create product</Link></> : 'No products found matching your search.'}</div>}</div></section></div>

 {mobile && categorySheet && sheetCategory && <FilterSheet title={sheetCategory.label} open onClose={() => setCategorySheet(false)} reset={<button type="button" onClick={() => chooseSubcategory(null)}>Reset</button>} resultCount={visible.length}>{[null, ...new Set(pool.filter(p => p.category === sheetCategory.id).map(p => p.subcategory))].map(value => <Checkbox sheet key={value ?? 'all'} label={value ?? `All ${sheetCategory.label.toLowerCase()}`} checked={subcategory === value} onChange={() => chooseSubcategory(value)}/>)}</FilterSheet>}
 {advanced && mobile ? <FilterSheet title="Advanced filter" open onClose={()=>{setFilters(draft);setAdvanced(false);}} reset={<button type="button" onClick={()=>setDraft({})}>Reset</button>} resultCount={visible.length}>{advancedGroups}</FilterSheet>:advanced && <MarketDialog title="Advanced filter" onClose={() => setAdvanced(false)}><div>{advancedGroups}</div><footer><button className="mk-link" onClick={() => setDraft({})}>Clear all filters</button><button className="cpf-btn-publish" onClick={() => { setFilters(draft); setAdvanced(false); }}>Apply{Object.values(draft).flat().length ? ` (${Object.values(draft).flat().length} active)` : ''}</button></footer></MarketDialog>}
 </main>;
}
