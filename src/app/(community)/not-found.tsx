import { NotFoundContent } from "@/components/ui/not-found-content";

// The community layout already renders the app shell; the root not-found page
// would add a second header.
export default function CommunityNotFound() {
  return <NotFoundContent />;
}
