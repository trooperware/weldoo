'use client';
import {useFreemium} from '@/components/plans/freemium';
import { useRouter } from 'next/navigation';
/* eslint-disable @next/next/no-img-element -- Private authenticated assets must bypass public image optimization. */
import Link from 'next/link';
import { ProductPlaceholder } from './icons';
import { useState } from 'react';
import { assetUrl, type Product, type Asset } from '@/lib/marketplace/model';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace/taxonomy';
import { MarketDialog } from './dialog';
export function ProductDetail({ product: p, assets, owner }: {
    product: Product;
    assets: Asset[];
    owner: boolean;
}) {
    const free=useFreemium();
  const router = useRouter();
    const [selected, setSelected] = useState(0), [contact, setContact] = useState(false), [message, setMessage] = useState(`Hello,\n\nI am interested in getting more details about the following product:\n\n• Product: ${p.name}\n• Manufacturer: ${p.brand || p.company}\n\nCould you please provide additional information including pricing, availability, and technical documentation?\n\nThank you.`), [request, setRequest] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState(false);
    async function send() { setBusy(true); setError(''); try {
        const response = await fetch('/api/marketplace/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: p.id, message, request }) });
        const result = await response.json();
        if (!response.ok)
            throw new Error(result.message);
        setContact(false);
        setSent(true);
        router.refresh();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Could not send message.');
    }
    finally {
        setBusy(false);
    } }
    return <main className="mkt-detail-wrap"><Link data-sheet-back className="mkt-detail-back" href="/marketplace"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Back to Marketplace</Link>{sent && <p role="status" className="mk-notice">Message sent.</p>}<div className="mkt-detail-layout"><div className="mkt-detail-main"><div className="mkt-gallery"><div className="mkt-gallery-main">{p.images[selected] ? <img src={assetUrl(p.images[selected])} alt={p.name}/> : <ProductPlaceholder name={p.brand || p.company} product={p.name}/>}</div>{p.images.length > 1 && <div className="mkt-gallery-thumbs">{p.images.map((image, index) => <button key={image} className={`mkt-gallery-thumb ${index === selected ? 'active' : ''}`} onClick={() => setSelected(index)} aria-label={`View image ${index + 1}`} aria-pressed={index === selected}><img src={assetUrl(image)} alt=""/></button>)}</div>}</div><section className="mkt-section-card"><h2 className="mkt-section-title">Description</h2><p className="mkt-desc" style={{ whiteSpace: 'pre-wrap' }}>{p.description}</p></section>{p.specs.length > 0 && <section className="mkt-section-card"><h2 className="mkt-section-title">Technical Specifications</h2><table className="mkt-specs-table"><tbody>{p.specs.map(([key, value], i) => <tr key={i}><td>{key}</td><td>{value}</td></tr>)}</tbody></table></section>}</div><aside className="mkt-detail-sidebar-card"><p className="mkt-detail-cat">{MARKETPLACE_CATEGORIES.find(c => c.id === p.category)?.label}</p><h1 className="mkt-detail-name">{p.name}</h1><p className="mkt-detail-company">By <strong>{p.company}</strong></p>{p.status === 'draft' && <p className="mk-notice">Draft · Only visible to you</p>}<div className="torch-market-detail-actions">{owner && <Link className="mkt-btn-edit-product" href={`/marketplace/${p.id}/edit`}><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>Edit product</Link>}{!owner && p.status === 'published' && <button className="mkt-btn-primary" data-premium="marketplace" onClick={() => { setRequest(crypto.randomUUID()); setContact(true); setError(''); }}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Request Information</button>}</div><hr className="mkt-detail-divider"/>{[['Manufacturer', p.brand || p.company], ['Category', MARKETPLACE_CATEGORIES.find(c => c.id === p.category)?.label], ['Subcategory', p.subcategory]].map(([label, value]) => <div className="mkt-detail-info-row" key={label}><span>{label}</span><span>{value}</span></div>)}{!free && p.documents.length > 0 && <section className="mkt-detail-files"><h2 className="mkt-detail-files-title">Additional info</h2>{p.documents.map(id => { const asset = assets.find(a => a.id === id); return <a href={assetUrl(id)} className="mkt-detail-file-item" key={id} download><span aria-hidden>↓</span><span className="mkt-detail-file-item-name">{asset?.name ?? 'Document'}</span><span className="mkt-detail-file-item-size">{asset ? `${(asset.size / 1048576).toFixed(1)} MB` : ''}</span></a>; })}</section>}</aside></div>
 {contact && <MarketDialog busy={busy} compact title="New message" onClose={() => { if (!busy)
        setContact(false); }}><div className="mk-dialog-body"><label className="mk-field">To<input value={p.company} readOnly/></label><label className="mk-field">Message<textarea value={message} maxLength={4000} rows={10} onChange={e => setMessage(e.target.value)}/></label>{error && <p role="alert" className="mk-error">{error}</p>}</div><footer><button className="mk-link" disabled={busy} onClick={() => setContact(false)}>Cancel</button><button className="cpf-btn-publish" disabled={busy || !message.trim()} onClick={send}>{busy ? 'Sending…' : 'Send'}</button></footer></MarketDialog>}</main>;
}
