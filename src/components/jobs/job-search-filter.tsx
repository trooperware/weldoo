"use client";
import { LiveSearch } from "@/components/ui/live-search";
export function JobSearchFilter() {
  return <LiveSearch label="Search jobs" placeholder="Search jobs..." clearSelection="job" className="min-w-0 flex-1 torch-wide:w-[200px]"/>;
}
