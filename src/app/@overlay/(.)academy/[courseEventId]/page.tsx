import AcademyDetailPage from "@/app/(community)/academy/[courseEventId]/page";
import { RouteSheet } from "@/components/ui/route-sheet";
import { AppShell } from "@/components/app/app-shell";
import { getAppShellAuth } from "@/lib/auth/session";

export default async function AcademyOverlay(props: Parameters<typeof AcademyDetailPage>[0]) {
  const [auth, content] = await Promise.all([getAppShellAuth(), AcademyDetailPage(props)]);
  // Interception bypasses the community layout. Keep desktop navigation in the
  // overlay while the existing mobile sheet rules hide the duplicated shell.
  return <RouteSheet title="Course details"><AppShell auth={auth}>{content}</AppShell></RouteSheet>;
}
