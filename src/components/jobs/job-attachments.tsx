import { getJobAttachments } from "@/lib/jobs/attachment-queries";
import { jobAttachmentHref, jobAttachmentSize } from "@/lib/jobs/attachments";

export async function JobAttachments({jobId}:{jobId:string}) {
  let items;
  try {items=await getJobAttachments(jobId);} catch {return <p role="alert" className="mt-torch-24 text-sm text-red-700">Could not load attachments. Please reload this job.</p>;}
  if(!items?.length) return null;
  return <section className="mt-torch-24 border-t border-weldoo-border-light pt-torch-20" aria-label="Additional info">
    <h3 className="mb-torch-12 text-base font-bold text-weldoo-ink">Additional info</h3>
    <div className="space-y-torch-8">{items.map(item=><a key={item.id} href={jobAttachmentHref(jobId,item.id)} title={`Download ${item.name}`} className="flex min-h-12 items-center gap-torch-12 rounded-xl border border-weldoo-border-light px-torch-12 py-torch-8 text-sm hover:border-weldoo-indigo">
      <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-weldoo-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
      <span className="min-w-0 flex-1 break-words">{item.name}</span><span className="shrink-0 text-xs text-weldoo-muted">{jobAttachmentSize(item.size)}</span><span aria-hidden="true" className="text-weldoo-indigo">↓</span>
    </a>)}</div>
  </section>;
}
