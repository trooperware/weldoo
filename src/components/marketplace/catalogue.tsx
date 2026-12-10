'use client';
/* eslint-disable @next/next/no-img-element -- Private authenticated assets must bypass public image optimization. */
import Link from 'next/link';
import { MobileCreateLink } from '@/components/ui/mobile-controls';
import { SearchField } from '@/components/ui/search-field';
import { MarketIcon, ProductPlaceholder } from './icons';
import { FilterOptions } from "@/components/ui/filter-options";
import { FilterSheet } from '@/components/ui/filter-sheet';
import { Checkbox } from '@/components/ui/choice';
import { useMobile } from '@/components/ui/use-mobile';
import { useState } from 'react';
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
    const [mine, setMine] = useState(company && initialMine), [categories, setCategories] = useState<string[]>([]), [subcategories, setSubcategories] = useState<string[]>([]), [query, setQuery] = useState(''), [list, setList] = useState(false), [advanced, setAdvanced] = useState(false), [filters, setFilters] = useState<Record<string, string[]>>({}), [draft, setDraft] = useState<Record<string, string[]>>({});
    const pool = products.filter(p => mine ? p.owner_id === actor : p.status === 'published');
    const categoryProducts = pool.filter(p => (!categories.length || categories.includes(p.category)) && (!subcategories.length || subcategories.includes(p.subcategory)));
    const brands = new Map<string, string>();
    for (const product of categoryProducts) {
        const label = product.brand.trim();
        if (label && !brands.has(label.toLowerCase())) brands.set(label.toLowerCase(), label);
    }
    for (const label of filters.brand ?? []) brands.set(label.toLowerCase(),label);
    const brandLabels = Array.from(brands.values()).sort((a, b) => a.localeCompare(b));
    const technicalGroups = new Map<string, {key:string;label:string;items:string[]}>();
    for (const [subcategory, definitions] of Object.entries(MARKETPLACE_FILTERS)) {
        for (const group of definitions) {
            if (!subcategories.includes(subcategory) && !filters[group.key]?.length) continue;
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
    function toggleSubcategory(value: string) {
        setSubcategories(previous => previous.includes(value) ? previous.filter(s => s !== value) : [...previous,value]);
    }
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
    const categoryPool = pool.filter(p=>!categories.length || categories.includes(p.category));
    const subcategoryOptions = [...new Set([...subcategories,...categoryPool.map(p=>p.subcategory)])];
    function selectCategory(value: string) {
        const next = categories.includes(value) ? categories.filter(id=>id!==value) : [...categories,value];
        setCategories(next);
    }
    return <main className="mkt-wrap">{company && <MobileCreateLink label="Create product" href="/marketplace/create"/>}<h1 className="sr-only">Marketplace</h1>{notice && <p className="mk-notice" role="status">{notice}</p>}<div className="mkt-layout"><aside className="mkt-sidebar"><div className="mkt-sidebar-card">{company && <div className="mkt-switch-pad"><div className="mkt-view-toggle">{[false, true].map(value => <button key={String(value)} className={`mkt-vt-btn ${mine === value ? 'active' : ''}`} onClick={() => { setMine(value); setCategories([]); setSubcategories([]); setFilters({}); }}>{value ? 'My products' : 'All products'}</button>)}</div></div>}
 <div className="flex flex-wrap gap-torch-8 p-torch-12">
   <FilterOptions label="Category" count={categories.length} resultCount={visible.length} reset={()=>setCategories([])}>
     {MARKETPLACE_CATEGORIES.filter(c=>pool.some(p=>p.category===c.id)).map(c=><Checkbox sheet key={c.id} label={c.label} checked={categories.includes(c.id)} onChange={()=>selectCategory(c.id)}/>)}
   </FilterOptions>
   <FilterOptions label="Subcategories" count={subcategories.length} resultCount={visible.length} reset={()=>setSubcategories([])}>
     {subcategoryOptions.map(value=><Checkbox sheet key={value} label={value} checked={subcategories.includes(value)} onChange={()=>toggleSubcategory(value)}/>)}
   </FilterOptions>
 </div></div></aside>
 <section className="mkt-main"><div className="mkt-toolbar"><div className="mkt-search"><SearchField aria-label="Search products, companies" placeholder="Search products, companies..." value={query} onChange={e => setQuery(e.target.value)}/></div>{groups.length > 0 && <AdvancedFilterButton className="mkt-advanced" count={selectedCount} open={advanced} onClick={()=>{setDraft(filters);setAdvanced(true);}}/>}<span className="mkt-count" role="status">{visible.length} result{visible.length !== 1 ? 's' : ''}</span><div className="mk-toolbar-actions"><button aria-label="Card view" aria-pressed={!list} className={`mkt-view-btn ${!list ? 'active' : ''}`} onClick={() => setList(false)}><MarketIcon name="grid"/></button><button aria-label="List view" aria-pressed={list} className={`mkt-view-btn ${list ? 'active' : ''}`} onClick={() => setList(true)}><MarketIcon name="list"/></button>{company && <Link prefetch={false} className="mk-create torch-mobile:hidden" href="/marketplace/create">＋ Create product</Link>}</div></div>
 <div className={`mkt-grid ${list ? 'list-view' : ''}`}>{visible.map(p => <Link prefetch={false} className="mkt-card" href={`/marketplace/${p.id}`} key={p.id}><div className="mkt-card-img">{p.images[0] ? <img src={assetUrl(p.images[0])} alt={p.name}/> : <ProductPlaceholder/>}<div className="mkt-card-badges">{p.isNew && <span className="mkt-badge mkt-badge-new">New</span>}{p.isSpecialOffer && <span className="mkt-badge mkt-badge-offer">Special offer</span>}</div></div><div className="mkt-card-body"><h2 className="mkt-card-name">{p.name}{p.status === 'draft' && <small> · Draft</small>}</h2><p className="mkt-card-company">{p.company}</p><p className="mkt-card-cat">{MARKETPLACE_CATEGORIES.find(c => c.id === p.category)?.label}</p><p className="mkt-card-subcat">{p.subcategory}</p></div></Link>)}{!visible.length && <div className="mk-empty">{mine && !pool.length ? <><h2>No products yet</h2><p>Create your first product listing to get started</p><Link prefetch={false} className="mk-create torch-mobile:hidden" href="/marketplace/create">＋ Create product</Link></> : 'No products found matching your search.'}</div>}</div></section></div>

 {advanced && mobile ? <FilterSheet title="Advanced filter" open onClose={()=>{setFilters(draft);setAdvanced(false);}} reset={<button type="button" onClick={()=>setDraft({})}>Reset</button>} resultCount={visible.length}>{advancedGroups}</FilterSheet>:advanced && <MarketDialog title="Advanced filter" onClose={() => setAdvanced(false)}><div>{advancedGroups}</div><footer><button className="mk-link" onClick={() => setDraft({})}>Clear all filters</button><button className="cpf-btn-publish" onClick={() => { setFilters(draft); setAdvanced(false); }}>Apply{Object.values(draft).flat().length ? ` (${Object.values(draft).flat().length} active)` : ''}</button></footer></MarketDialog>}
 </main>;
}
