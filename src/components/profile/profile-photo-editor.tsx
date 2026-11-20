"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button, FormError } from "@/components/ui";

export function ProfilePhotoEditor({ currentUrl, initial, square = false, enabled = false }: { enabled?: boolean; currentUrl: string | null; initial: string; square?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { return () => { if (preview) URL.revokeObjectURL(preview); }; }, [preview]);
  function changeOpen(next: boolean) {
    if (lock.current) return;
    setOpen(next); setFile(null); setPreview(""); setError("");
  }
  function select(next?: File) {
    if (!next || lock.current) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type) || !next.size || next.size > 5 * 1024 * 1024) { setError("Use a JPG, PNG or WebP image of 5 MB or less."); return; }
    setFile(next); setPreview(URL.createObjectURL(next)); setError("");
  }
  function selected(event: ChangeEvent<HTMLInputElement>) { select(event.target.files?.[0]); event.target.value = ""; }
  function dropped(event: DragEvent<HTMLButtonElement>) { event.preventDefault(); select(event.dataTransfer.files[0]); }
  async function save() {
    if (!file || lock.current) return;
    lock.current = true; setPending(true); setError("");
    try {
      const data = new FormData(); data.set("photo", file);
      const response = await fetch("/api/profile/photo", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || result.status !== "success") { setError(result.message ?? "Could not save your photo."); return; }
      setOpen(false); setFile(null); setPreview(""); router.refresh();
    } catch { setError("Photo saving could not be confirmed. Reopen your profile to check it before trying again."); }
    finally { lock.current = false; setPending(false); }
  }
  return <>
    <button disabled={!enabled} title={enabled ? undefined : "Photo editing is not available yet."} aria-label="Change photo" className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-weldoo-indigo text-white" onClick={() => changeOpen(true)} type="button">
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.5 4h-5L8 7H4v13h16V7h-4z"/><circle cx="12" cy="13" r="3"/></svg>
    </button>
    <FeedDialog busy={pending} onOpenChange={changeOpen} open={open} title="Update profile photo" footer={<><Button disabled={pending} onClick={() => changeOpen(false)} variant="ghost">Cancel</Button><Button disabled={!file || pending} onClick={() => void save()}>{pending ? "Saving…" : "Save photo"}</Button></>}>
      <div className={`mx-auto mb-torch-24 flex h-36 w-36 items-center justify-center overflow-hidden bg-weldoo-indigo text-4xl font-bold text-white ${square ? "rounded-2xl" : "rounded-full"}`}>
        {preview || currentUrl ? (
          // Local object URLs are previews, not image-optimisation requests.
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="Profile photo preview" className="h-full w-full object-cover" src={preview || currentUrl || undefined} />
        ) : initial}
      </div>
      <button className="flex min-h-36 w-full flex-col items-center justify-center gap-torch-8 rounded-xl border-2 border-dashed border-weldoo-border-light px-torch-16 py-torch-24 text-weldoo-ink hover:border-weldoo-indigo" disabled={pending} onClick={() => input.current?.click()} onDragOver={event => event.preventDefault()} onDrop={dropped} type="button">
        <span className="text-sm font-semibold">Click to upload or drag &amp; drop</span><span className="text-xs text-weldoo-muted">JPG, PNG or WebP · Max 5 MB</span>
      </button>
      <input accept="image/jpeg,image/png,image/webp" hidden onChange={selected} ref={input} type="file" />
      <FormError className="mt-torch-12">{error}</FormError>
    </FeedDialog>
  </>;
}
