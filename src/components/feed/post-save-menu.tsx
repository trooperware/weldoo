"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
export function PostSaveMenu({ postId, initialIsSaved }: { postId: string; initialIsSaved: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialIsSaved);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function toggle() {
    if (lock.current) return;
    lock.current = true; setPending(true); setError("");
    try {
      const response = await fetch(`/api/feed/posts/${postId}/save`, { method: saved ? "DELETE" : "POST" });
      if (!response.ok) { setError("Could not update saved post. Try again."); return; }
      setSaved(!saved); router.refresh();
    } catch { setError("Could not update saved post. Try again."); }
    finally { lock.current = false; setPending(false); }
  }
  return <><button data-premium="default" aria-busy={pending} className="flex min-h-11 w-full items-center gap-torch-8 rounded-lg px-torch-12 py-torch-10 text-left text-size-meta font-medium hover:bg-weldoo-bg disabled:opacity-60" disabled={pending} onClick={() => void toggle()} role="menuitem" type="button"><svg aria-hidden="true" className="h-4 w-4 shrink-0" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>{saved ? "Remove from saved" : "Save post"}</button>{error ? <p className="px-torch-12 py-torch-8 text-xs text-red-600" role="alert">{error}</p> : null}</>;
}
