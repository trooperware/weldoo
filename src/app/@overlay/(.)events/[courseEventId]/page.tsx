import EventDetailPage from "@/app/(community)/events/[courseEventId]/page";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function EventDetailOverlay(props: Parameters<typeof EventDetailPage>[0]) {
  return <RouteSheet title="Event details">{await EventDetailPage(props)}</RouteSheet>;
}
