import Link from "next/link";
import { Badge } from "@/components/ui";
import { businessTypeLabel, type OrganisationStatus } from "@/lib/constants/organisation-profile";

export function OrganisationBusinessTypes({ businessTypes }: { businessTypes: string[] }) {
  return <div className="flex flex-wrap gap-torch-6">{businessTypes.map(value => <span className="rounded-full border border-weldoo-indigo bg-weldoo-indigo px-torch-10 py-torch-2 text-size-caption font-semibold text-white" key={value}>{businessTypeLabel(value)}</span>)}</div>;
}

export function OrganisationProfileBadges({ businessTypes, currentStatus, editHref }: {
  businessTypes: string[]; currentStatus: OrganisationStatus; editHref?: string;
}) {
  const statusLabel = currentStatus === "hiring" ? "Hiring" : "No status";
  return <>
    {editHref ? <Link aria-label={`Edit current status: ${statusLabel}`} className="inline-flex min-h-7 items-center gap-torch-6 rounded-full border border-weldoo-border-light px-torch-12 py-torch-4 text-xs font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo" href={`${editHref}#organisation-details`}>
      {statusLabel}<span aria-hidden="true">↗</span>
    </Link> : currentStatus === "hiring" ? <Badge variant="default">Hiring</Badge> : null}
    {businessTypes.map((value) => <Badge key={value} variant="default">{businessTypeLabel(value)}</Badge>)}
  </>;
}
