import CreateCoursePage from "@/app/(community)/academy/create/page";
import { RouteSheet } from "@/components/ui/route-sheet";
export default async function CreateCourseOverlay(props: Parameters<typeof CreateCoursePage>[0]) { return <RouteSheet title="Create course" form>{await CreateCoursePage(props)}</RouteSheet>; }
