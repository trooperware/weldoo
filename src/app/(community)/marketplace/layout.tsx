import { notFound, redirect } from 'next/navigation';
import { getAppShellAuth } from '@/lib/auth/session';
import { marketplaceEnabled } from '@/lib/marketplace/server';
import '@/components/marketplace/marketplace.css';
export const metadata = { title: 'Marketplace | Weldoo', robots: { index: false, follow: false } };
export default async function Layout({ children }: {
    children: React.ReactNode;
}) {
    if (!marketplaceEnabled())
        notFound();
    const auth = await getAppShellAuth();
    if (!auth || auth.status !== 'active')
        redirect('/auth/sign-in?redirectTo=%2Fmarketplace');
    if (!auth.onboardingCompleted)
        redirect('/onboarding');
    return <>{children}</>;
}
