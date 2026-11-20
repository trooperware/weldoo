"use client";

import { jobExternalUrl } from "@/lib/jobs/presentation";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AutoDismissNotice, Button, FormError } from "@/components/ui";
import type { JobApplicationSummary } from "@/lib/jobs/applications";

type CompanyApplicationsManagerProps = {
  viewerId: string;
  applications: JobApplicationSummary[];
};

type SaveState = {
  message?: string;
  status?: "error" | "success";
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
  }).format(new Date(value));
}

function statusLabel(status: string) {
  if (status === "contacted") return "Contacted";
  if (status === "rejected") return "Rejected";
  if (status === "viewed") return "Viewed";
  return "Submitted";
}

export function CompanyApplicationsManager({
  applications,
  viewerId,
}: CompanyApplicationsManagerProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [state, setState] = useState<SaveState>({});

  async function updateStatus(applicationId: string, status: "contacted" | "rejected" | "viewed") {
    setPendingId(applicationId);
    setState({});

    try {
      const response = await fetch(`/api/company/applications/${applicationId}`, {
        body: JSON.stringify({ status }),
        headers: { "Content-Type": "application/json", "X-Weldoo-Viewer":viewerId },
        method: "PATCH",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status === "error") {
        setState(payload);
        return;
      }

      setState({
        message: payload.message ?? "Application updated.",
        status: "success",
      });
      router.refresh();
    } catch (error) {
      setState({
        message:
          error instanceof Error ? error.message : "Could not update application.",
        status: "error",
      });
    } finally {
      setPendingId(null);
    }
  }

  if (!applications.length) {
    return (
      <div className="rounded-torch-lg border border-weldoo-border-light bg-white p-torch-32 text-center shadow-weldoo-sm">
        <h2 className="text-xl font-extrabold text-weldoo-ink">No applications yet</h2>
        <p className="mt-torch-8 text-sm text-weldoo-muted">
          Applications to your published jobs will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-torch-16">
      <FormError>{state.status === "error" ? state.message : null}</FormError>
      <AutoDismissNotice message={state.status === "success" ? state.message : null} />

      {applications.map((application) => (
        <article
          className="rounded-torch-lg border border-weldoo-border-light bg-white p-torch-20 shadow-weldoo-sm"
          key={application.id}
        >
          <div className="flex flex-col gap-torch-16 torch-wide:flex-row torch-wide:items-start torch-wide:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-torch-8">
                <h2 className="text-lg font-extrabold text-weldoo-ink">
                  {application.applicant?.display_name ?? "Weldoo professional"}
                </h2>
                <span className="rounded-full bg-weldoo-indigo/10 px-torch-10 py-torch-4 text-size-badge font-bold text-weldoo-indigo">
                  {statusLabel(application.status)}
                </span>
              </div>
              <p className="mt-torch-4 text-size-meta text-weldoo-muted">
                {application.applicant?.headline ?? "Professional profile"} ·{" "}
                {application.applicant?.location ?? "Location not set"}
              </p>
              <p className="mt-torch-4 text-size-meta font-semibold text-weldoo-ink">
                {application.job?.title ?? "Job"}
              </p>
              <p className="mt-torch-4 text-size-caption text-weldoo-muted">
                Applied {formatDate(application.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-torch-8">
              <Button
                disabled={pendingId === application.id}
                onClick={() => updateStatus(application.id, "viewed")}
                size="md"
                type="button"
                variant="ghost"
              >
                Mark viewed
              </Button>
              <Button
                disabled={pendingId === application.id}
                onClick={() => updateStatus(application.id, "contacted")}
                size="md"
                type="button"
                variant="secondary"
              >
                Contacted
              </Button>
              <Button
                disabled={pendingId === application.id}
                onClick={() => updateStatus(application.id, "rejected")}
                size="md"
                type="button"
                variant="danger"
              >
                Reject
              </Button>
            </div>
          </div>

          {application.message ? (
            <p className="mt-torch-16 whitespace-pre-line rounded-weldoo-sm bg-weldoo-bg px-torch-16 py-torch-12 text-sm leading-torch-1-4 text-weldoo-ink">
              {application.message}
            </p>
          ) : null}

          {jobExternalUrl(application.external_cv_url) ? (
            <a
              className="mt-torch-12 inline-flex text-size-meta font-semibold text-weldoo-indigo hover:underline"
              href={jobExternalUrl(application.external_cv_url)!}
              rel="noopener noreferrer"
              target="_blank"
            >
              Open external CV
            </a>
          ) : null}
        </article>
      ))}
    </div>
  );
}
