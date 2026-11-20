import {AppShell} from './app-shell';
import {getAppShellAuth} from '@/lib/auth/session';
import {NotFoundContent} from '@/components/ui/not-found-content';
export async function NotFoundPage(props:Parameters<typeof NotFoundContent>[0]) {
 const auth=await getAppShellAuth().catch(()=>undefined);
 return <AppShell auth={auth}><NotFoundContent {...props}/></AppShell>;
}
