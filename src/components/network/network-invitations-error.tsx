"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function NetworkInvitationsError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <div className="py-torch-24" role="alert"><p className="text-sm text-weldoo-slate">Could not load invitations. Please try again.</p><button className="mt-torch-8 min-h-11 font-semibold text-weldoo-indigo disabled:opacity-60" disabled={pending} onClick={() => startTransition(() => router.refresh())} type="button">{pending ? "Retrying…" : "Retry invitations"}</button></div>;
}
