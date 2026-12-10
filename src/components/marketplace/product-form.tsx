'use client';
/* eslint-disable @next/next/no-img-element -- Private authenticated assets must bypass public image optimization. */
import {FormErrorSummary} from '@/components/ui/form-error-summary';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace/taxonomy';
import { assetUrl, productSchema, type ProductInput, type Asset } from '@/lib/marketplace/model';
import { MarketDialog } from './dialog';
export function ProductForm({ initial, assets: initialAssets = [] }: {
    initial?: ProductInput;
    assets?: Asset[];
}) {
    const [dirty,setDirty]=useState(false),[cancelOpen,setCancelOpen]=useState(false),[fieldErrors,setFieldErrors]=useState<Record<string,string>>({});
    useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>event.preventDefault();window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
    const router = useRouter(), id = useRef(initial?.id ?? ''), lock = useRef(false);
    const [form, setForm] = useState<ProductInput>(initial ?? { id: '', name: '', category: '', subcategory: '', brand: '', description: '', isNew: false, isSpecialOffer: false, status: 'draft', specs: [['', '']], images: [], documents: [] }), [assets, setAssets] = useState(initialAssets), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState(''), [confirmDelete, setConfirmDelete] = useState(false);
    function patch<K extends keyof ProductInput>(key: K, value: ProductInput[K]) { setDirty(true);setForm(p => ({ ...p, [key]: value })); }
    async function upload(files: FileList | null, kind: 'image' | 'document') {
        if (!files?.length || lock.current)
            return;
        lock.current = true;
        setUploading(true);
        setError('');
        try {
            if (kind === 'image' && form.images.length + files.length > 6)
                throw new Error('Choose up to 6 images.');
            if (kind === 'document' && form.documents.length + files.length > 20)
                throw new Error('Choose up to 20 documents.');
            for (const file of Array.from(files)) {
                if (file.size > 10485760)
                    throw new Error('Each file must be no larger than 10 MB.');
                const prepared = await fetch('/api/marketplace/assets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'prepare', type: file.type, size: file.size }) });
                const target = await prepared.json();
                if (!prepared.ok)
                    throw new Error(target.message);
                const { error: uploadError } = await createSupabaseBrowserClient().storage.from('marketplace-staging').uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
                if (uploadError)
                    throw uploadError;
                const response = await fetch('/api/marketplace/assets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'complete', id: target.id, name: file.name.slice(0, 200) }) });
                const asset = await response.json();
                if (!response.ok)
                    throw new Error(asset.message);
                if (asset.kind !== kind)
                    throw new Error(kind === 'image' ? 'Choose an image.' : 'Choose a PDF document.');
                setDirty(true);
                setAssets(a => [...a, asset]);
                setForm(p => ({ ...p, [kind === 'image' ? 'images' : 'documents']: [...p[kind === 'image' ? 'images' : 'documents'], asset.id] }));
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Upload failed.');
        }
        finally {
            lock.current = false;
            setUploading(false);
        }
    }
    async function save(status: 'draft' | 'published') {
        if (lock.current)
            return;
        if (!id.current)
            id.current = crypto.randomUUID();
        setFieldErrors({});
        const parsed = productSchema.safeParse({ ...form, id: id.current, status, specs: form.specs.filter(([k, v]) => k.trim() || v.trim()) });
        if (!parsed.success) {
            setFieldErrors(Object.fromEntries(parsed.error.issues.map(issue=>[String(issue.path[0]),issue.message])));
            setError(parsed.error.issues[0]?.message ?? 'Check all required fields.');
            return;
        }
        lock.current = true;
        setBusy(true);
        setError('');
        try {
            const response = await fetch('/api/marketplace/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed.data) });
            const result = await response.json();
            if (!response.ok)
                throw new Error(result.message);
            setDirty(false);
            router.push(initial ? `/marketplace/${result.id}` : status === 'draft' ? '/marketplace?view=mine&saved=draft' : '/marketplace?saved=published');
            router.refresh();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Could not save.');
            lock.current = false;
            setBusy(false);
        }
    }
    async function remove() { if (lock.current)
        return; lock.current = true; setBusy(true); setError(''); try {
        const response = await fetch(`/api/marketplace/products?id=${initial!.id}`, { method: 'DELETE' });
        const result = await response.json();
        if (!response.ok)
            throw new Error(result.message);
        router.push('/marketplace');
        router.refresh();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Could not delete.');
        setConfirmDelete(false);
        setBusy(false);
        lock.current = false;
    } }
    function submit(e: FormEvent) { e.preventDefault(); void save('published'); }
    const leave=()=>router.push(initial?`/marketplace/${initial.id}`:'/marketplace');
    const invalid=(key:string)=>({id:`product-${key}`,name:key,'aria-invalid':Boolean(fieldErrors[key]),'aria-describedby':fieldErrors[key]?`product-${key}-error`:undefined});
    const fieldError=(key:string)=>fieldErrors[key]?<span id={`product-${key}-error`} className="torch-field-error">{fieldErrors[key]}</span>:null;
    return <main className="mkt-wrap"><form data-dirty={dirty?"true":undefined} data-save-pending={busy||uploading?"true":undefined} onChangeCapture={()=>setDirty(true)} noValidate className="mk-form" onSubmit={submit}><h1>{initial ? 'Edit product' : 'Create product listing'}</h1><FormErrorSummary message={error} errors={fieldErrors}/><fieldset disabled={busy || uploading}><section className="cpf-section"><h2 className="cpf-section-title">Basic information</h2><label className="mk-field">Product name *<input {...invalid("name")} required maxLength={180} placeholder="e.g. TransSteel 2200 Compact" value={form.name} onChange={e => patch('name', e.target.value)}/>{fieldError('name')}</label><div className="mk-two"><label className="mk-field">Category *<select {...invalid("category")} required value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value, subcategory: '' }))}><option value="">Select category…</option>{MARKETPLACE_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select>{fieldError("category")}</label><label className="mk-field">Subcategory *<select {...invalid("subcategory")} required disabled={!form.category} value={form.subcategory} onChange={e => patch('subcategory', e.target.value)}><option value="">{form.category ? "Select subcategory…" : "Select category first…"}</option>{MARKETPLACE_CATEGORIES.find(c => c.id === form.category)?.subs.map(s => <option key={s}>{s}</option>)}</select>{fieldError("subcategory")}</label></div><label className="mk-field">Brand / Manufacturer<input maxLength={180} placeholder="e.g. Fronius, Kemppi, ESAB…" value={form.brand} onChange={e => patch('brand', e.target.value)}/></label><div className="mk-field">Labels<div className="mk-labels"><label><input type="checkbox" checked={form.isNew} onChange={e => patch('isNew', e.target.checked)}/><span className="mkt-badge mkt-badge-new">New</span></label><label><input type="checkbox" checked={form.isSpecialOffer} onChange={e => patch('isSpecialOffer', e.target.checked)}/><span className="mkt-badge mkt-badge-offer ml-0!">Special offer</span></label></div></div></section>
 <section className="cpf-section"><h2 className="cpf-section-title">Description</h2><label className="mk-field">Product description *<textarea {...invalid("description")} required maxLength={20000} value={form.description} onChange={e => patch('description', e.target.value)} placeholder="Describe what the product is, what it does, and who it's for…"/>{fieldError("description")}</label></section>
 <section className="cpf-section"><h2 className="cpf-section-title">Product images</h2><p className="mk-field"><span>Images <span className="font-normal">— up to 6 photos</span></span></p><div className="mk-images">{form.images.map((image, index) => <div className="cpf-img-thumb" key={image}><img src={assetUrl(image)} alt={`Product photo ${index + 1}`}/><button type="button" className="cpf-img-del" aria-label={`Remove image ${index + 1}`} onClick={() => patch('images', form.images.filter(i => i !== image))}>×</button></div>)}{form.images.length < 6 && <label className="cpf-img-add" role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.currentTarget.querySelector('input')?.click();
    } }}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>Add image</span><input aria-label="Add image" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => { void upload(e.target.files, 'image'); e.target.value = ''; }}/></label>}</div></section>
 <section className="cpf-section"><div className="mk-section-heading"><h2 className="cpf-section-title">Technical specifications</h2><button className="cpf-add-spec-btn" type="button" onClick={() => patch('specs', [...form.specs, ['', '']])} disabled={form.specs.length >= 80}>＋ Add specification</button></div><div className="mk-specs">{form.specs.map(([key, value], index) => <div className="cpf-spec-row" key={index}><input aria-label={`Specification ${index + 1} name`} placeholder="Property (e.g. Duty cycle)" value={key} maxLength={120} onChange={e => patch('specs', form.specs.map((row, i) => i === index ? [e.target.value, row[1]] : row))}/><input aria-label={`Specification ${index + 1} value`} placeholder="Value (e.g. 60% at 220A)" value={value} maxLength={1000} onChange={e => patch('specs', form.specs.map((row, i) => i === index ? [row[0], e.target.value] : row))}/><button type="button" aria-label={`Remove specification ${index + 1}`} className="cpf-spec-del" onClick={() => patch('specs', form.specs.filter((_, i) => i !== index))}>×</button></div>)}{!form.specs.length && <p>No specifications yet — click Add specification to start building the table.</p>}</div></section>
 <section className="cpf-section"><h2 className="cpf-section-title">Additional files</h2><p className="mk-field"><span>Documents <span className="font-normal">— data sheets, manuals, certificates (PDF · max 10 MB each)</span></span></p>{form.documents.map(document => <div className="mk-file" key={document}><span>{assets.find(a => a.id === document)?.name ?? 'Document'}</span><button type="button" aria-label={`Remove ${assets.find(a => a.id === document)?.name ?? 'document'}`} onClick={() => patch('documents', form.documents.filter(i => i !== document))}>×</button></div>)}<label className="mk-upload" role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.currentTarget.querySelector('input')?.click();
    } }}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m21 11-9 9a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8"/></svg><span><strong>Click to attach PDF or document</strong><small>PDF · max 10 MB per file</small></span><input aria-label="Attach documents" type="file" accept="application/pdf" multiple onChange={e => { void upload(e.target.files, 'document'); e.target.value = ''; }}/></label></section>
 </fieldset>{uploading && <p className="mk-notice" role="status">Uploading…</p>}<div className="cpf-actions"><button className="mk-link" type="button" disabled={busy||uploading} onClick={()=>dirty?setCancelOpen(true):leave()}>Cancel</button>{initial && <button type="button" className="mk-danger" disabled={busy || uploading} onClick={() => setConfirmDelete(true)}>Delete product</button>}<button className="cpf-btn-draft" type="button" disabled={busy || uploading} onClick={() => save('draft')}>Save draft</button><button className="cpf-btn-publish" disabled={busy || uploading} type="submit">{busy ? 'Saving…' : 'Publish product'}</button></div></form>
 {cancelOpen&&<MarketDialog title="Leave without saving?" onClose={()=>setCancelOpen(false)}><div className="mk-dialog-body">Your changes have not been saved.</div><footer><button type="button" className="mk-link" onClick={()=>setCancelOpen(false)}>Keep editing</button><button type="button" className="cpf-btn-publish" onClick={leave}>Discard changes</button></footer></MarketDialog>}
 {confirmDelete && <MarketDialog busy={busy} title="Delete product?" onClose={() => { if (!busy)
        setConfirmDelete(false); }}><div className="mk-dialog-body">Are you sure you want to delete <strong>{form.name}</strong>? This cannot be undone.</div><footer><button className="mk-link" onClick={() => setConfirmDelete(false)} disabled={busy}>Keep product</button><button className="cpf-btn-publish" onClick={remove} disabled={busy}>Yes, delete</button></footer></MarketDialog>}</main>;
}
