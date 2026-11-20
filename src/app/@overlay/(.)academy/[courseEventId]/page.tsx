import AcademyDetailPage from "@/app/(community)/academy/[courseEventId]/page";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function AcademyOverlay(props: Parameters<typeof AcademyDetailPage>[0]) { return <RouteSheet title="Course details">{await AcademyDetailPage(props)}</RouteSheet>; }
