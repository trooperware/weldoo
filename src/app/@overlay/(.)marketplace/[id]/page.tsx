import ProductPage from "@/app/(community)/marketplace/[id]/page";
import MarketplaceLayout from "@/app/(community)/marketplace/layout";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function ProductOverlay(props: Parameters<typeof ProductPage>[0]) { return <RouteSheet title="Product details">{await MarketplaceLayout({children:await ProductPage(props)})}</RouteSheet>; }
