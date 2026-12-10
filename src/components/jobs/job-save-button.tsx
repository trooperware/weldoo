"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

type JobSaveButtonProps = {
  viewerId?: string|null;
  initialSaved: boolean;
  jobId: string;
  signedIn: boolean;
};

export function JobSaveButton({ initialSaved, jobId, signedIn, viewerId }: JobSaveButtonProps) {
  const router = useRouter();
  const saving = useRef(false);
  const [state, setState] = useState({
    error: "",
    isSaved: initialSaved,
    jobId,
    pending: false,
  });
  const isCurrentJob = state.jobId === jobId;
  const error = isCurrentJob ? state.error : "";
  const isSaved = isCurrentJob ? state.isSaved : initialSaved;
  const pending = isCurrentJob ? state.pending : false;

  async function toggleSave() {
    if (!signedIn || pending || saving.current) return;
    saving.current=true;

    const nextSaved = !isSaved;
    const previousSaved = isSaved;
    setState({ error: "", isSaved: nextSaved, jobId, pending: true });

    try {
      const response = await fetch(`/api/jobs/${jobId}/save`, {
        headers:viewerId?{"X-Weldoo-Viewer":viewerId}:{},
        method: nextSaved ? "POST" : "DELETE",
      });

      const payload = (await response.json().catch(() => null)) as {status?:string; message?: string } | null;
      if (!response.ok || payload?.status !== "success") {
        setState({
          error: payload?.message ?? "Could not update saved state.",
          isSaved: previousSaved,
          jobId,
          pending: false,
        });
        return;
      }

      router.refresh();
    } catch {
      setState({
        error: "Could not update saved state.",
        isSaved: previousSaved,
        jobId,
        pending: false,
      });
      return;
    } finally {
      saving.current=false;
      setState((current) =>
        current.jobId === jobId ? { ...current, pending: false } : current,
      );
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-torch-4">
      <button
        aria-busy={pending}
        className={cn(
          "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] px-torch-20 text-size-caption font-semibold leading-none tracking-[-0.01em] text-weldoo-indigo transition",
          isSaved ? "border-weldoo-indigo bg-weldoo-indigo/10" : "border-weldoo-indigo",
          !signedIn || pending ? "opacity-60" : "hover:bg-weldoo-indigo/5",
        )}
        disabled={!signedIn || pending}
        data-premium="default" onClick={toggleSave}
        type="button"
      >
        {isSaved ? "Saved ✓" : "Save"}
      </button>
      {error ? (
        <span role="alert" className="max-w-40 text-size-badge font-medium leading-torch-1-4 text-red-600">
          {error}
        </span>
      ) : null}
    </span>
  );
}
