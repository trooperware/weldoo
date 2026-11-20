import { notFound } from 'next/navigation';
import { getAppShellIdentity } from '@/lib/auth/session';
import { EditorShell } from '@/components/marketplace/editor-shell';
import { ProductForm } from '@/components/marketplace/product-form';
import { marketplaceActor } from '@/lib/marketplace/server';
export default async function Page() { if ((await getAppShellIdentity())?.profileType !== 'company')
    notFound(); await marketplaceActor(true); return <EditorShell><ProductForm /></EditorShell>; }
