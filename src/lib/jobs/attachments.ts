import { featureEnabled } from "@/lib/features";
import { z } from "zod";

export const JOB_ATTACHMENT_BUCKET = "job-attachments";
export const JOB_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const JOB_ATTACHMENT_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
} as const;
export const jobAttachmentSchema = z.object({
  id:z.string().uuid(), name:z.string().trim().min(1).max(200).refine(value=>!/[\r\n/\\]/.test(value)),
  path:z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|doc|docx|txt)$/),
  size:z.number().int().min(1).max(JOB_ATTACHMENT_MAX_BYTES),
  type:z.enum(Object.values(JOB_ATTACHMENT_TYPES) as [string,...string[]]),
}).superRefine((item,ctx)=>{
  const extension=item.name.split(".").pop()?.toLowerCase() as keyof typeof JOB_ATTACHMENT_TYPES;
  if (!extension || !(extension in JOB_ATTACHMENT_TYPES) || item.type!==JOB_ATTACHMENT_TYPES[extension] || item.path.split("/")[1]!==`${item.id}.${extension}`) ctx.addIssue({code:"custom",message:"The attachment metadata is inconsistent."});
});
export const jobAttachmentsSchema = z.array(jobAttachmentSchema).max(20).refine(items=>new Set(items.map(item=>item.id)).size===items.length);
export type JobAttachment = z.infer<typeof jobAttachmentSchema>;
export function jobAttachmentsEnabled(){return featureEnabled("JOB_ATTACHMENTS_V23");}
export function jobAttachmentHref(jobId:string,id:string){return `/api/jobs/${jobId}/attachments/${id}`;}
export function jobAttachmentSize(size:number){return size>=1024*1024?`${(size/(1024*1024)).toFixed(1)} MB`:`${Math.max(1,Math.round(size/1024))} KB`;}
