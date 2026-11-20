import { isSameOrigin } from "@/lib/request-origin";
import sharp from 'sharp';
import { z } from 'zod';
import { marketplaceActor } from '@/lib/marketplace/server';
import { MessageAccessError, messageErrorResponse } from '@/lib/messages/access';
export const runtime = 'nodejs';
const schema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('prepare'), type: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']), size: z.number().int().min(1).max(10485760) }),
    z.object({ action: z.literal('complete'), id: z.uuid(), name: z.string().min(1).max(200) })
]);
export async function POST(request: Request) {
    try {
        if (!isSameOrigin(request))
            throw new MessageAccessError('Invalid origin.', 403);
        const { db, actor } = await marketplaceActor(true);
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
            throw new MessageAccessError('Choose an image or PDF up to 10 MB.', 400);
        const input = parsed.data;
        if (input.action === 'prepare') {
            const id = crypto.randomUUID(), path = `${actor}/${id}`;
            const { data, error } = await db.storage.from('marketplace-staging').createSignedUploadUrl(path);
            if (error || !data)
                throw error ?? new Error('Upload unavailable');
            return Response.json({ id, path, token: data.token });
        }
        const path = `${actor}/${input.id}`;
        const { data: previous } = await db.from('marketplace_assets').select('id,name,size,kind').eq('id', input.id).eq('owner_id', actor).maybeSingle();
        if (previous)
            return Response.json(previous);
        const { data: file, error: readError } = await db.storage.from('marketplace-staging').download(path);
        if (readError || !file || file.size < 1 || file.size > 10485760)
            throw new MessageAccessError('Upload unavailable or too large. Please select the file again.', 400);
        let bytes = Buffer.from(await file.arrayBuffer());
        let type = 'application/pdf';
        let kind: 'image' | 'document' = 'document';
        if (bytes.subarray(0, 5).toString() !== '%PDF-') {
            try {
                bytes = await sharp(bytes, { limitInputPixels: 40000000 }).rotate().resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
            }
            catch {
                throw new MessageAccessError('Choose a supported image (JPEG, PNG or WebP) or PDF.', 400);
            }
            type = 'image/webp';
            kind = 'image';
        }
        const { error } = await db.storage.from('marketplace').upload(path, bytes, { contentType: type, upsert: false });
        if (error && !String(error.message).toLowerCase().includes('already exists'))
            throw error;
        const asset = { id: input.id, owner_id: actor, path, name: input.name, size: bytes.length, kind };
        const { error: saveError } = await db.from('marketplace_assets').insert(asset as never);
        if (saveError)
            throw saveError;
        await db.storage.from('marketplace-staging').remove([path]);
        return Response.json({ id: asset.id, name: asset.name, size: asset.size, kind });
    }
    catch (e) {
        return messageErrorResponse(e);
    }
}
