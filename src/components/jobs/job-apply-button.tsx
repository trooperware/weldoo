"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button, FormError } from "@/components/ui";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { z } from "zod";
import { cn } from "@/lib/utils";
import type { JobApplicationFieldErrors } from "@/lib/validators/job-application";

type ApplyState = {
  errors?: JobApplicationFieldErrors;
  message?: string;
  status?: "error" | "success";
};

type JobApplyButtonProps = {
  viewerId?: string|null;
  existingApplication?: {
    createdAt: string;
    status: string;
  } | null;
  jobId: string;
  jobSummary?: {
    company: string;
    location?: string | null;
    logoUrl?: string | null;
    title: string;
  };
  profileSummary?: {
    avatarUrl?: string | null;
    displayName: string;
    headline?: string | null;
  };
  profileType?: string | null;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
  }).format(new Date(value));
}

const jobActionButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-torch-20 text-size-caption font-semibold leading-none tracking-[-0.01em] transition";

const primaryJobActionButtonClass =
  "bg-torch-gradient-indigo text-white shadow-torch-cta hover:brightness-105";

function ApplyIcon() {
  return (
    <svg aria-hidden="true" className="h-3 w-3" fill="none" viewBox="0 0 24 24">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <polyline points="15 3 21 3 21 9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <line x1="10" x2="21" y1="14" y2="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

export function JobApplyButton({
  existingApplication,
  jobId,
  jobSummary,
  profileSummary,
  profileType,
  viewerId,
}: JobApplyButtonProps) {
  const router = useRouter();
  const submitting = useRef(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [state, setState] = useState<ApplyState>({});
  const appliedAt = existingApplication?.createdAt ?? submittedAt;

  if (appliedAt) {
    return (
      <button
        className={cn(
          jobActionButtonClass,
          "border-[1.5px] border-weldoo-indigo text-weldoo-indigo opacity-80",
        )}
        title={`Applied ${formatDate(appliedAt)}`}
        disabled
        type="button"
      >
        ✓ Applied
      </button>
    );
  }

  if (profileType !== "professional") {
    return (
      <>
        <button
          className={cn(jobActionButtonClass, primaryJobActionButtonClass, "gap-torch-6")}
          data-premium="apply" onClick={() => setOpen(true)}
          type="button"
        >
          <ApplyIcon />
          Apply now
        </button>

        <FeedDialog
          description={
            profileType
              ? "Only professional profiles can apply to jobs on Weldoo."
              : "Sign in with a professional profile to apply to this job."
          }
          footer={null}
          onOpenChange={value=>{if(!pending)setOpen(value);}}
          busy={pending}
          open={open}
          title={profileType ? "Professional profile required" : "Sign in to apply"}
        >
          <div className="space-y-torch-16">
            <p className="text-sm leading-torch-1-4 text-weldoo-muted">
              {profileType
                ? "Company and training provider accounts can browse jobs, but applications are limited to professional profiles."
                : "After signing in, you can confirm your application and share your professional profile with the employer."}
            </p>
            <div className="flex justify-end gap-torch-8">
              <Button disabled={pending} onClick={() => setOpen(false)} type="button" variant="ghost">
                Cancel
              </Button>
              {!profileType ? (
                <Link
                  className="inline-flex min-h-11 items-center justify-center rounded-weldoo-sm bg-weldoo-indigo px-torch-16 text-sm font-semibold text-white shadow-weldoo-md transition hover:brightness-105"
                  href={`/auth/sign-in?redirectTo=${encodeURIComponent(`/jobs/${jobId}`)}`}
                >
                  Sign in
                </Link>
              ) : null}
            </div>
          </div>
        </FeedDialog>
      </>
    );
  }

  async function handleConfirm() {
    if (submitting.current) return;
    submitting.current=true;
    setPending(true);
    setState({});

    try {
      const formData = new FormData();
      formData.set(
        "message",
        "Application confirmed through Weldoo profile sharing.",
      );
      formData.set("externalCvUrl", "");

      const response = await fetch(`/api/jobs/${jobId}/applications`, {
        body: formData,
        headers:viewerId?{"X-Weldoo-Viewer":viewerId}:{},
        method: "POST",
      });
      const rawPayload: unknown = await response.json().catch(()=>null);
      const parsedPayload = z.object({status:z.enum(["error","success"]),message:z.string().optional(),applicationId:z.string().optional(),errors:z.object({message:z.string().optional(),externalCvUrl:z.string().optional()}).optional()}).safeParse(rawPayload);
      if (!parsedPayload.success) {
        setState({status:"error",message:"The application could not be confirmed. Reopen this job to check its status before retrying."});
        return;
      }
      const payload = parsedPayload.data;

      if (!response.ok || payload.status !== "success") {
        setState({...payload,status:"error",message:payload.message??"Could not submit application."});
        if (response.status === 409) {
          router.refresh();
        }
        return;
      }

      if (!z.object({status:z.literal("success"),applicationId:z.string().uuid()}).safeParse(payload).success) {
        setState({status:"error",message:"The application could not be confirmed. Reopen this job to check its status before retrying."});
        return;
      }
      setState({
        message: payload.message ?? "Application submitted.",
        status: "success",
      });
      setSubmittedAt(new Date().toISOString());
      setOpen(false);
      router.refresh();
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not submit application.",
        status: "error",
      });
    } finally {
      submitting.current=false;
      setPending(false);
    }
  }

  return (
    <>
      <button
        className={cn(jobActionButtonClass, primaryJobActionButtonClass, "gap-torch-6")}
        data-premium="apply" onClick={() => setOpen(true)}
        type="button"
      >
        <ApplyIcon />
        Apply now
      </button>

      <FeedDialog
        footer={null}
        onOpenChange={value=>{if(!pending)setOpen(value);}}
          busy={pending}
        open={open}
        title="Confirm application"
      >
        <div className="space-y-torch-16">
          <FormError>{state.status === "error" ? state.message : null}</FormError>
          {state.errors?.message || state.errors?.externalCvUrl ? (
            <FormError>
              {state.errors.message ?? state.errors.externalCvUrl ?? null}
            </FormError>
          ) : null}
          <div className="flex items-center gap-torch-14 rounded-xl bg-[var(--torch-bg)] px-torch-16 py-torch-14">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-torch-input bg-white text-base font-extrabold text-weldoo-indigo">
              {jobSummary?.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt=""
                  className="h-full w-full object-contain"
                  src={jobSummary.logoUrl}
                />
              ) : (
                (jobSummary?.company ?? "W").slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-size-body-long font-bold text-weldoo-ink">
                {jobSummary?.title ?? "Selected job"}
              </div>
              <div className="mt-torch-2 truncate text-size-meta text-weldoo-muted">
                {jobSummary?.company ?? "Weldoo company"}
                {jobSummary?.location ? ` · ${jobSummary.location}` : ""}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-torch-12">
            <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-weldoo-indigo text-sm font-bold text-white">
              {profileSummary?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt=""
                  className="h-full w-full object-cover"
                  src={profileSummary.avatarUrl}
                />
              ) : (
                (profileSummary?.displayName ?? "W").slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-size-ui font-bold text-weldoo-ink">
                {profileSummary?.displayName ?? "Weldoo professional"}
              </div>
              <div className="mt-torch-2 truncate text-xs text-weldoo-muted">
                {profileSummary?.headline ?? "Professional profile"}
              </div>
            </div>
          </div>
          <p className="text-size-meta leading-torch-1-4 text-weldoo-muted">
            Your profile (name, role, and current avatar) will be shared with the employer as your application.
          </p>
          <div className="flex justify-end gap-torch-8">
            <Button disabled={pending} onClick={() => setOpen(false)} type="button" variant="ghost">
              Cancel
            </Button>
            <Button
              className=""
              disabled={pending || state.status === "success"}
              onClick={handleConfirm}
              type="button"
            >
              {pending ? "Applying..." : "Confirm application"}
            </Button>
          </div>
        </div>
      </FeedDialog>
    </>
  );
}
