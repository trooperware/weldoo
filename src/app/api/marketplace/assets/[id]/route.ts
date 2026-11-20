import { marketplaceActor } from '@/lib/marketplace/server';
import { messageErrorResponse, MessageAccessError } from '@/lib/messages/access';
export async function GET(_: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { db } = await marketplaceActor();
        const { id } = await params;
        const { data: row, error } = await db.from('marketplace_assets').select('*').eq('id', id).maybeSingle();
        const asset = row as {
            path: string;
            kind: string;
            name: string;
        } | null;
        if (error || !asset)
            throw new MessageAccessError('File not found.', 404);
        const { data, error: downloadError } = await db.storage.from('marketplace').download(asset.path);
        if (downloadError || !data)
            throw new MessageAccessError('File unavailable.', 404);
        return new Response(data, { headers: { 'Content-Type': asset.kind === 'image' ? 'image/webp' : 'application/pdf', 'Content-Disposition': `${asset.kind === 'image' ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(asset.name)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
    }
    catch (e) {
        return messageErrorResponse(e);
    }
}
