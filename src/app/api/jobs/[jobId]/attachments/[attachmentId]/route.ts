import {premiumResponse} from "@/lib/plans/freemium";
import { z } from "zod";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { JOB_ATTACHMENT_BUCKET, jobAttachmentsEnabled, jobAttachmentsSchema } from "@/lib/jobs/attachments";

export async function GET(_request:Request,{params}:{params:Promise<{jobId:string;attachmentId:string}>}) {
  const denied=await premiumResponse(); if(denied)return denied;
  if(!jobAttachmentsEnabled()) return NextResponse.json({message:"Not found."},{status:404});
  const {jobId,attachmentId}=await params;
  if(!z.string().uuid().safeParse(jobId).success||!z.string().uuid().safeParse(attachmentId).success) return NextResponse.json({message:"Not found."},{status:404});
  const client=await createSupabaseServerClient();
  const {data,error}=await client.from("jobs").select("attachments").eq("id",jobId).maybeSingle();
  if(error) return NextResponse.json({message:"Could not load this attachment."},{status:503});
  const parsed=jobAttachmentsSchema.safeParse((data as {attachments:unknown}|null)?.attachments);
  const item=parsed.success?parsed.data.find(item=>item.id===attachmentId):null;
  if(!item) return NextResponse.json({message:"Attachment not found."},{status:404});
  // Both job metadata and the private object are checked with the request's RLS session.
  const {data:signed,error:storageError}=await client.storage.from(JOB_ATTACHMENT_BUCKET).createSignedUrl(item.path,60,{download:item.name});
  if(storageError||!signed) return NextResponse.json({message:"Could not download this attachment."},{status:503});
  return NextResponse.redirect(signed.signedUrl,{status:303,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
}
