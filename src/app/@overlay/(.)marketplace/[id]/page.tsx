import ProductPage from "@/app/(community)/marketplace/[id]/page";
import MarketplaceLayout from "@/app/(community)/marketplace/layout";
import { RouteSheet } from "@/components/ui/route-sheet";
import { AppShell } from "@/components/app/app-shell";
import { getAppShellAuth } from "@/lib/auth/session";

export default async function ProductOverlay(props: Parameters<typeof ProductPage>[0]) {
  const [auth, content] = await Promise.all([getAppShellAuth(), ProductPage(props)]);
  const marketplace = await MarketplaceLayout({ children: content });
  return <RouteSheet title="Product details" fullPage><AppShell auth={auth}>{marketplace}</AppShell></RouteSheet>;
}
