"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { JOB_ATTACHMENT_BUCKET, JOB_ATTACHMENT_MAX_BYTES, JOB_ATTACHMENT_TYPES, jobAttachmentSize, type JobAttachment } from "@/lib/jobs/attachments";

export function JobAttachmentField({viewerId, initial = [], onBusyChange}: {viewerId: string; initial?: JobAttachment[]; onBusyChange: (busy: boolean) => void}) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function add(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (!files.length || lock.current) return;
    if (items.length + files.length > 20) { setError("Attach up to 20 documents."); onBusyChange(false); return; }
    for (const file of files) {
      const extension = file.name.split(".").pop()?.toLowerCase();
      if (!extension || !(extension in JOB_ATTACHMENT_TYPES) || file.size === 0 || file.size > JOB_ATTACHMENT_MAX_BYTES || file.name.length > 200 || /[\r\n/\\]/.test(file.name)) {
        setError("Use PDF, DOC, DOCX or TXT documents, up to 10 MB per file, with a valid file name."); onBusyChange(false); return;
      }
    }
    lock.current = true; setBusy(true); onBusyChange(true); setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const {data:{user},error:authError} = await supabase.auth.getUser();
      if (authError || user?.id !== viewerId) throw new Error("Your session has changed. Reload before attaching files.");
      for (const file of files) {
        const extension = file.name.split(".").pop()!.toLowerCase() as keyof typeof JOB_ATTACHMENT_TYPES;
        const id = crypto.randomUUID(), path = `${viewerId}/${id}.${extension}`, type = JOB_ATTACHMENT_TYPES[extension];
        const {error:uploadError} = await supabase.storage.from(JOB_ATTACHMENT_BUCKET).upload(path, file, {contentType:type,upsert:false});
        if (uploadError) throw new Error(`Could not attach ${file.name}. Select it again to retry.`);
        setItems(current => [...current, {id,path,type,name:file.name,size:file.size}]);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not attach documents."); }
    finally { lock.current = false; setBusy(false); onBusyChange(false); }
  }
  return <section>
    <h2 className="torch-field-label">Attachments <span className="font-normal">(optional)</span></h2>
    <input type="hidden" name="attachments" value={JSON.stringify(items)}/>
    <ul className="mb-torch-8 space-y-torch-8">{items.map(item => <li key={item.id} className="flex items-center gap-torch-12 rounded-lg border border-weldoo-border-light px-torch-12 py-torch-8">
      <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{item.name}</p><p className="text-xs text-weldoo-muted">{jobAttachmentSize(item.size)}</p></div>
      <button type="button" disabled={busy} aria-label={`Remove attachment: ${item.name}`} className="h-9 w-9 text-xl text-weldoo-muted" onClick={()=>{setItems(current=>current.filter(entry=>entry.id!==item.id));setError("");onBusyChange(false);}}>×</button>
    </li>)}</ul>
    <label className="flex cursor-pointer items-center gap-torch-12 rounded-torch-md border-2 border-dashed border-[var(--torch-border-focus)] bg-weldoo-bg px-torch-16 py-torch-14 hover:border-weldoo-indigo focus-within:outline-2 focus-within:outline-weldoo-indigo">
      <svg aria-hidden="true" className="h-6 w-6 shrink-0 text-weldoo-indigo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m21 11-9 9a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8"/></svg>
      <span><strong className="block text-[13px] font-semibold text-weldoo-indigo">{busy ? "Attaching documents…" : "Click to attach PDF or document"}</strong><span className="text-xs text-weldoo-muted">PDF, DOC, DOCX, TXT · max 10 MB per file</span></span>
      <input aria-label="Attach documents" type="file" accept=".pdf,.doc,.docx,.txt" multiple disabled={busy} className="sr-only" onChange={add}/>
    </label>
    {error ? <p role="alert" className="mt-torch-8 text-sm text-red-600">{error}</p> : null}
  </section>;
}
