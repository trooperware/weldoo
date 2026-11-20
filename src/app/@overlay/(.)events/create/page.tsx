import CreateEventPage from "@/app/(community)/events/create/page";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function CreateEventOverlay(props: Parameters<typeof CreateEventPage>[0]) {
  return <RouteSheet title="Create event" form>{await CreateEventPage(props)}</RouteSheet>;
}
