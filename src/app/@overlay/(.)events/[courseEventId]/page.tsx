import EventDetailPage from "@/app/(community)/events/[courseEventId]/page";
import { RouteSheet } from "@/components/ui/route-sheet";
import { AppShell } from "@/components/app/app-shell";
import { getAppShellAuth } from "@/lib/auth/session";
export default async function EventDetailOverlay(props: Parameters<typeof EventDetailPage>[0]) {
  const [auth, content] = await Promise.all([getAppShellAuth(), EventDetailPage(props)]);
  // Calling the page directly does not run its community layout. Restore the
  // shell inside a full-page overlay, including mobile navigation.
  return <RouteSheet title="Event details" fullPage><AppShell auth={auth}>{content}</AppShell></RouteSheet>;
}
