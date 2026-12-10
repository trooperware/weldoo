import ProductPage from "@/app/(community)/marketplace/create/page";
import MarketplaceLayout from "@/app/(community)/marketplace/layout";
import { RouteSheet } from "@/components/ui/route-sheet";
import { AppShell } from "@/components/app/app-shell";
import { getAppShellAuth } from "@/lib/auth/session";

export default async function CreateProductOverlay() {
  const [auth, content] = await Promise.all([getAppShellAuth(), ProductPage()]);
  // The intercepted page bypasses the community layout. Keep its header in
  // desktop views; the existing mobile sheet CSS hides the duplicate shell.
  const marketplace = await MarketplaceLayout({ children: content });
  return <RouteSheet title="Create product" form className="torch-create-sheet"><AppShell auth={auth}>{marketplace}</AppShell></RouteSheet>;
}
