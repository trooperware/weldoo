import ProductPage from "@/app/(community)/marketplace/[id]/edit/page";
import MarketplaceLayout from "@/app/(community)/marketplace/layout";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function EditProductOverlay(props: Parameters<typeof ProductPage>[0]) { return <RouteSheet title="Edit product" form>{await MarketplaceLayout({children:await ProductPage(props)})}</RouteSheet>; }
