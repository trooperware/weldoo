import ProductPage from "@/app/(community)/marketplace/create/page";
import MarketplaceLayout from "@/app/(community)/marketplace/layout";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function CreateProductOverlay() { return <RouteSheet title="Create product" form>{await MarketplaceLayout({children:await ProductPage()})}</RouteSheet>; }
