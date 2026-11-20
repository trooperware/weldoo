import { getAppShellIdentity } from '@/lib/auth/session';
import { EditorShell } from '@/components/marketplace/editor-shell';
import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/marketplace/product-form';
import { listProducts, marketplaceActor } from '@/lib/marketplace/server';
import type { Asset } from '@/lib/marketplace/model';
export default async function Page({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    if ((await getAppShellIdentity())?.profileType !== 'company')
        notFound();
    const { id } = await params;
    const { db, actor } = await marketplaceActor(true);
    const p = (await listProducts(id)).find(p => p.id === id && p.owner_id === actor);
    if (!p)
        notFound();
    const ids = [...p.images, ...p.documents];
    const { data, error } = ids.length ? await db.from('marketplace_assets').select('id,name,size,kind').in('id', ids) : { data: [], error: null };
    if (error)
        throw error;
    const initial = { id: p.id, name: p.name, category: p.category, subcategory: p.subcategory, brand: p.brand, description: p.description, isNew: p.isNew, isSpecialOffer: p.isSpecialOffer, status: p.status, specs: p.specs, images: p.images, documents: p.documents };
    return <EditorShell><ProductForm initial={initial} assets={(data ?? []) as Asset[]}/></EditorShell>;
}
