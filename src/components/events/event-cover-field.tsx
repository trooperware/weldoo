"use client";

import { useEffect, useId, useRef, useState } from "react";
import { EVENT_COVER_MAX_BYTES, EVENT_COVER_PATH, EVENT_COVER_TYPES, eventCoverHref } from "@/lib/events/covers";

export function EventCoverField({ viewerId, initialPath, value, onChange, onUploadingChange, onInvalidChange, disabled = false, name, uploadUrl="/api/events/covers", itemLabel="event" }: {
  uploadUrl?:string;itemLabel?:string;viewerId: string; initialPath?: string | null; value?: string; onChange?: (value: string) => void;
  onUploadingChange?: (value: boolean) => void; onInvalidChange?: (value: boolean) => void; disabled?: boolean; name?: string;
}) {
  const id = useId(), input = useRef<HTMLInputElement>(null), busy = useRef(false);
  const [stored, setStored] = useState(initialPath ?? ""), [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false), [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null), [reload, setReload] = useState(0);
  const path = value ?? stored;
  const src = preview ?? (eventCoverHref(path) ? `${eventCoverHref(path)}?preview=${reload}` : null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => onInvalidChange?.(false), [onInvalidChange]);
  function showError(message: string | null) { setError(message); onInvalidChange?.(Boolean(message)); }
  function update(next: string) { setStored(next); onChange?.(next); setFailed(null); }
  const [dragging, setDragging] = useState(false);
  async function upload(file?: File) {
    if (!file || disabled || busy.current) return;
    if (!EVENT_COVER_TYPES.includes(file.type) || !file.size || file.size > EVENT_COVER_MAX_BYTES) { showError("Choose a JPG, PNG or WebP image of 3 MB or less."); return; }
    busy.current = true; setUploading(true); onUploadingChange?.(true); showError(null); setPreview(URL.createObjectURL(file));
    try {
      const form = new FormData(); form.set("cover", file);
      const response = await fetch(uploadUrl, { method: "POST", body: form, signal: AbortSignal.timeout(15000), headers: { "X-Weldoo-Viewer": viewerId } });
      const result: unknown = await response.json().catch(() => null);
      const payload = result as { status?: string; path?: string; message?: string } | null;
      if (!response.ok || payload?.status !== "success" || typeof payload.path !== "string" || !EVENT_COVER_PATH.test(payload.path) || !payload.path.startsWith(`${viewerId}/`)) {
        showError(typeof payload?.message === "string" ? payload.message : "Could not upload the cover. Please retry."); return;
      }
      update(payload.path);
    } catch { showError("Could not upload the cover. Check your connection and retry."); }
    finally { busy.current = false; setUploading(false); onUploadingChange?.(false); setPreview(null); }
  }
  return <div className="min-w-0">
    <label className="mb-torch-6 block torch-field-label" htmlFor={id}>Cover image</label>
    {name ? <input name={name} type="hidden" value={path}/> : null}
    <input accept="image/jpeg,image/png,image/webp" aria-describedby={`${id}-hint`} aria-label={`${itemLabel} cover file`} hidden disabled={disabled || uploading} id={id} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void upload(file); }} ref={input} type="file"/>
    <button aria-describedby={`${id}-hint`} aria-label={path ? "Replace cover image" : "Upload cover image"} className={`torch-upload-zone relative h-40 min-w-0 overflow-hidden disabled:opacity-60 ${dragging ? "dragging" : ""} ${src && failed !== src ? "p-0" : ""}`}
      onDragOver={event => { event.preventDefault(); if (!disabled && !uploading) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files[0]); }} disabled={disabled || uploading} onClick={() => input.current?.click()} type="button">
      {src && failed !== src ? (
        // eslint-disable-next-line @next/next/no-img-element -- Local preview/private authenticated media endpoint, with no shared image cache.
        <img alt={`${itemLabel} cover preview`} className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(src)} ref={image => { if (image?.complete && image.naturalWidth === 0) setFailed(src); }} src={src}/>
      ) : <span className="flex flex-col items-center gap-torch-8 px-torch-16 text-center"><svg aria-hidden="true" className="size-[var(--torch-icon-xl)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span className="text-size-ui font-semibold text-weldoo-ink">{failed ? "Cover preview unavailable" : "Click to upload cover image"}</span><span className="text-size-caption font-normal text-weldoo-muted">Recommended: 1200 × 630 px</span></span>}
    </button>
    <p className="mt-torch-6 text-xs leading-torch-1-4 text-weldoo-muted" id={`${id}-hint`}>JPG, PNG or WebP · Up to 3 MB. Save the {itemLabel} to apply the cover.</p>
    {uploading ? <p className="mt-torch-8 text-sm text-weldoo-indigo" role="status">Uploading cover…</p> : null}
    {error ? <div className="mt-torch-8"><p className="text-sm text-red-700" role="alert">{error}</p><button className="min-h-11 text-sm font-semibold text-weldoo-indigo" onClick={() => showError(null)} type="button">{path ? "Keep previous cover" : "Continue without cover"}</button></div> : null}
    {path && !uploading && failed ? <button className="min-h-11 text-sm font-semibold text-weldoo-indigo" disabled={disabled} onClick={() => { setFailed(null); setReload(value => value + 1); }} type="button">Retry preview</button> : null}
  </div>;
}
