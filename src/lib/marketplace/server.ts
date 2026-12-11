import { featureEnabled } from "@/lib/features";
import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MessageAccessError, requireMessageActor } from '@/lib/messages/access';
import type { Database } from '@/types/database';
import type { Product } from './model';
export const marketplaceEnabled = () => featureEnabled("MARKETPLACE_V23");
export async function marketplaceActor(company = false) {
    if (!marketplaceEnabled())
        throw new MessageAccessError('Marketplace is not available.', 404);
    const db = await createSupabaseServerClient();
    const actor = await requireMessageActor(db);
    if (company) {
        const { data } = await db.from('profiles').select('profile_type').eq('id', actor).single();
        if ((data as {
            profile_type: string;
        } | null)?.profile_type !== 'company')
            throw new MessageAccessError('A Company profile is required.', 403);
    }
    return { db, actor };
}
export async function listProducts(id?: string): Promise<Product[]> {
    const { db } = await marketplaceActor();
    const rows: Database['public']['Tables']['marketplace_products']['Row'][] = [];
    for (let offset = 0;; offset += 500) {
        let query = db.from('marketplace_products').select('*').order('created_at', { ascending: false }).order('id').range(offset, offset + 499);
        if (id)
            query = query.eq('id', id);
        const { data, error } = await query;
        if (error)
            throw new Error('Could not load products. Please try again.');
        rows.push(...(data ?? []) as Database['public']['Tables']['marketplace_products']['Row'][]);
        if ((data?.length ?? 0) < 500)
            break;
    }
    const owners = [...new Set(rows.map(p => p.owner_id))];
    const { data: companies, error: companyError } = owners.length ? await db.from('companies').select('owner_profile_id,name').in('owner_profile_id', owners) : { data: [], error: null };
    if (companyError)
        throw companyError;
    const companyRows = (companies ?? []) as {
        owner_profile_id: string;
        name: string;
    }[];
    return rows.map(p => ({ id: p.id, owner_id: p.owner_id, company: companyRows.find(c => c.owner_profile_id === p.owner_id)?.name ?? 'Company', name: p.name, category: p.category, subcategory: p.subcategory, brand: p.brand, description: p.description, isNew: p.is_new, isSpecialOffer: p.is_special_offer, status: p.status, specs: p.specs as [
            string,
            string
        ][], images: p.images, documents: p.documents, updated_at: p.updated_at }));
}
