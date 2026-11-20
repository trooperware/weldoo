import { isSameOrigin } from "@/lib/request-origin";
import { marketplaceActor } from '@/lib/marketplace/server';
import { productSchema } from '@/lib/marketplace/model';
import { messageErrorResponse, MessageAccessError } from '@/lib/messages/access';
export async function POST(request: Request) {
    try {
        if (!isSameOrigin(request))
            throw new MessageAccessError('Invalid origin.', 403);
        const { db, actor } = await marketplaceActor(true);
        const input = productSchema.safeParse(await request.json().catch(() => null));
        if (!input.success)
            throw new MessageAccessError(input.error.issues[0]?.message ?? 'Check the product fields.', 400);
        const p = input.data;
        const { error } = await db.from('marketplace_products').upsert({ id: p.id, owner_id: actor, name: p.name, category: p.category, subcategory: p.subcategory, brand: p.brand, description: p.description, is_new: p.isNew, is_special_offer: p.isSpecialOffer, status: p.status, specs: p.specs, images: p.images, documents: p.documents } as never);
        if (error)
            throw new MessageAccessError('Could not save the product. Your changes are still here; please retry.', 503);
        return Response.json({ id: p.id });
    }
    catch (e) {
        return messageErrorResponse(e);
    }
}
export async function DELETE(request: Request) {
    try {
        if (!isSameOrigin(request))
            throw new MessageAccessError('Invalid origin.', 403);
        const { db, actor } = await marketplaceActor(true);
        const id = new URL(request.url).searchParams.get('id');
        if (!id || !/^[0-9a-f-]{36}$/i.test(id))
            throw new MessageAccessError('Invalid product.', 400);
        const { data, error } = await db.from('marketplace_products').delete().eq('id', id).eq('owner_id', actor).select('id').maybeSingle();
        if (error)
            throw error;
        if (!data)
            throw new MessageAccessError('Product not found.', 404);
        return Response.json({ deleted: true });
    }
    catch (e) {
        return messageErrorResponse(e);
    }
}
