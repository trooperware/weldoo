import type {Metadata} from 'next';
import {AppShell} from '@/components/app/app-shell';
import {NotificationCenter} from '@/components/notifications/notification-center';
import {getAppShellAuth,requireCompletedOnboarding} from '@/lib/auth/session';
import {getNotificationDropdownData} from '@/lib/notifications/queries';
import {createSupabaseServerClient} from '@/lib/supabase/server';
export const metadata:Metadata={title:'Notifications | Weldoo'};
export default async function NotificationsPage(){const [{profile},auth]=await Promise.all([requireCompletedOnboarding(),getAppShellAuth()]);const initial=await getNotificationDropdownData(await createSupabaseServerClient(),profile.id);return <AppShell auth={auth}><main className="mx-auto max-w-[1128px] px-torch-16 py-torch-32 torch-mobile:px-0 torch-mobile:py-0"><NotificationCenter initial={initial}/></main></AppShell>;}
