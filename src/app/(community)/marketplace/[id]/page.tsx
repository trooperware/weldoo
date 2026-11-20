import {z} from "zod";
import { notFound } from 'next/navigation';
import { ProductDetail } from '@/components/marketplace/product-detail';
import { listProducts, marketplaceActor } from '@/lib/marketplace/server';
import type { Asset } from '@/lib/marketplace/model';
export default async function Page({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const { id } = await params;
  if(!z.string().uuid().safeParse(id).success)notFound();
    const [{ db, actor }, products] = await Promise.all([marketplaceActor(), listProducts(id)]);
    const product = products.find(p => p.id === id);
    if (!product)
        notFound();
    const { data, error } = product.documents.length ? await db.from('marketplace_assets').select('id,name,size,kind').in('id', product.documents) : { data: [], error: null };
    if (error)
        throw error;
    return <ProductDetail product={product} assets={(data ?? []) as Asset[]} owner={product.owner_id === actor}/>;
}
