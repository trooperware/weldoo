import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { jobAttachmentsEnabled, jobAttachmentsSchema } from "@/lib/jobs/attachments";

export const getJobAttachments = cache(async(jobId:string)=>{
  if(!jobAttachmentsEnabled()) return [];
  const client=await createSupabaseServerClient();
  const {data,error}=await client.from("jobs").select("attachments").eq("id",jobId).maybeSingle();
  if(error) throw new Error("Could not load attachments.");
  return data?jobAttachmentsSchema.parse((data as {attachments:unknown}).attachments):null;
});
