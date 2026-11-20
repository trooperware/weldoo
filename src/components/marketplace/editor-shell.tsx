import { getAppShellAuth } from '@/lib/auth/session';
import { getHomeProfileIdentity } from '@/lib/home/profile-card';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { HomeProfileCard } from '@/components/feed/home-profile-card';
export async function EditorShell({ children }: {
    children: React.ReactNode;
}) {
    const auth = await getAppShellAuth();
    const identity = auth ? await getHomeProfileIdentity(await createSupabaseServerClient(), auth) : null;
    return <div className="mk-editor-layout"><HomeProfileCard auth={auth} identity={identity} profileActionHref="/company/edit" profileTypeLabel="Company"/>{children}</div>;
}
