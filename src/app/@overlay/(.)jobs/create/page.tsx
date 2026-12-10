import CreateJobPage from "@/app/(community)/jobs/create/page";
import CommunityLayout from "@/app/(community)/layout";
import { RouteSheet } from "@/components/ui/route-sheet";

export default async function CreateJobOverlay(props: Parameters<typeof CreateJobPage>[0]) {
  return (
    <RouteSheet title="Post a job" form className="torch-create-sheet">
      <CommunityLayout><CreateJobPage {...props}/></CommunityLayout>
    </RouteSheet>
  );
}
