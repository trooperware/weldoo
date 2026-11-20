import { Catalogue } from '@/components/marketplace/catalogue';
import { getAppShellIdentity } from '@/lib/auth/session';
import { listProducts } from '@/lib/marketplace/server';
export default async function Page({ searchParams }: {
    searchParams: Promise<{
        view?: string;
        saved?: string;
    }>;
}) { const selection = await searchParams; const [auth, products] = await Promise.all([getAppShellIdentity(), listProducts()]); return <Catalogue initialMine={selection.view === 'mine'} notice={selection.saved === 'draft' ? 'Draft saved.' : selection.saved === 'published' ? 'Product published.' : ''} products={products} actor={auth!.profileId!} company={auth!.profileType === 'company'}/>; }
