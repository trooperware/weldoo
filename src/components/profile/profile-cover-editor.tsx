"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button, FormError } from "@/components/ui";
import type { CoverPosition } from "@/lib/profile/cover";

export function ProfileCoverEditor({ currentUrl, currentPosition, enabled = false }: { enabled?: boolean; currentUrl: string | null; currentPosition: CoverPosition }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const drag = useRef<{ clientX: number; clientY: number; x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [position, setPosition] = useState(currentPosition);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const source = preview || currentUrl;
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  function changeOpen(next: boolean) {
    if (lock.current) return;
    setOpen(next); setFile(null); setPreview(""); setPosition(currentPosition); setError(""); drag.current = null;
  }
  function select(next?: File) {
    if (!next || lock.current) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type) || !next.size || next.size > 5 * 1024 * 1024) { setError("Use a JPG, PNG or WebP image of 5 MB or less."); return; }
    setFile(next); setPreview(URL.createObjectURL(next)); setPosition({ x: 50, y: 50 }); setError("");
  }
  function selected(event: ChangeEvent<HTMLInputElement>) { select(event.target.files?.[0]); event.target.value = ""; }
  function dropped(event: DragEvent<HTMLButtonElement>) { event.preventDefault(); select(event.dataTransfer.files[0]); }
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!source || pending) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { clientX: event.clientX, clientY: event.clientY, ...position };
  }
  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    setPosition({ x: clamp(drag.current.x + (drag.current.clientX - event.clientX) * .07), y: clamp(drag.current.y + (drag.current.clientY - event.clientY) * .07) });
  }
  async function save(remove = false) {
    if ((!source && !remove) || lock.current) return;
    lock.current = true; setPending(true); setError("");
    try {
      const data = new FormData(); data.set("x", String(position.x)); data.set("y", String(position.y));
      if (remove) data.set("remove", "true"); else if (file) data.set("cover", file);
      const response = await fetch("/api/profile/cover", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || result.status !== "success") { setError(result.message ?? "Could not save your cover."); return; }
      setOpen(false); setFile(null); setPreview(""); router.refresh();
    } catch { setError("Cover saving could not be confirmed. Reopen your profile to check it before trying again."); }
    finally { lock.current = false; setPending(false); }
  }
  return <>
    <button disabled={!enabled} title={enabled ? undefined : "Cover editing is not available yet."} aria-label="Change cover photo" className="absolute right-3 top-2.5 z-torch-raised flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm hover:bg-black/55" onClick={() => changeOpen(true)} type="button">
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14.5 4h-5L8 7H4v13h16V7h-4z"/><circle cx="12" cy="13" r="3"/></svg>
    </button>
    <FeedDialog busy={pending} onOpenChange={changeOpen} open={open} title="Update cover photo" footer={<>{currentUrl ? <Button className="mr-auto" disabled={pending} onClick={() => void save(true)} variant="ghost">Remove</Button> : null}<Button disabled={pending} onClick={() => changeOpen(false)} variant="ghost">Cancel</Button><Button disabled={!source || pending} onClick={() => void save()}>{pending ? "Saving…" : "Save photo"}</Button></>}>
      <div aria-label="Cover photo preview" className="relative h-40 w-full touch-none select-none overflow-hidden rounded-torch-input border-2 border-weldoo-border-light bg-torch-gradient-night" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onKeyDown={event => {
        if (!source || pending || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault(); setPosition(value => ({ x: clamp(value.x + (event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0)), y: clamp(value.y + (event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0)) }));
      }} role="img" style={{ cursor: source ? "grab" : "default" }} tabIndex={source ? 0 : undefined}>
        {source ? <>
          {/* Object URLs are local previews and must not use image optimisation. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" className="h-full w-full object-cover" draggable={false} src={source} style={{ objectPosition: `${position.x}% ${position.y}%` }}/>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-black/45 px-torch-12 py-torch-4 text-xs text-white backdrop-blur-sm">Drag to reposition</span></div>
        </> : null}
      </div>
      {source ? <p className="mb-torch-16 mt-torch-6 text-center text-size-caption text-weldoo-muted">Drag the image to choose the visible area</p> : <div className="mb-torch-16"/>}
      <button className="flex min-h-32 w-full flex-col items-center justify-center gap-torch-8 rounded-xl border-2 border-dashed border-weldoo-border-light p-torch-16 hover:border-weldoo-indigo" disabled={pending} onClick={() => input.current?.click()} onDragOver={event => event.preventDefault()} onDrop={dropped} type="button"><span className="text-sm font-semibold">{source ? "Upload a different photo" : "Click to upload or drag & drop"}</span><span className="text-xs text-weldoo-muted">JPG, PNG or WebP · Recommended 1500×500 · Max 5 MB</span></button>
      <input accept="image/jpeg,image/png,image/webp" hidden onChange={selected} ref={input} type="file" />
      <FormError className="mt-torch-12">{error}</FormError>
    </FeedDialog>
  </>;
}
