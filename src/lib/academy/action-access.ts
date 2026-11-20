import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export class AcademyActionError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}
export function academyActionFailure(error: unknown) {
  return NextResponse.json({status:"error",message:error instanceof AcademyActionError?error.message:"Could not update this item. Please try again."},{status:error instanceof AcademyActionError?error.status:503});
}
export async function requireAcademyAction(request: Request, courseEventId: string, published: boolean) {
  if (!z.string().uuid().safeParse(courseEventId).success) throw new AcademyActionError(400,"Invalid course or event.");
  const supabase=await createSupabaseServerClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user) throw new AcademyActionError(401,"Sign in to update your saved items or interests.");
  const expected=request.headers.get("X-Weldoo-Viewer");
  if(expected && expected!==user.id) throw new AcademyActionError(409,"Your session has changed. Reload this page before trying again.");
  const {data,error}=await supabase.from("profiles").select("id, profile_type, status, onboarding_completed").eq("id",user.id).maybeSingle();
  if(error) throw new AcademyActionError(503,"Could not verify your account. Please try again.");
  const profile=data as Pick<Tables<"profiles">,"id"|"profile_type"|"status"|"onboarding_completed">|null;
  if(!profile || profile.status!=="active" || !profile.onboarding_completed || !["professional","company","training_provider"].includes(profile.profile_type)) throw new AcademyActionError(403,"An active, completed member profile is required.");
  // Removal remains possible for an own saved item/interest after unpublishing.
  if(!published) return {supabase,user,target:null};
  const {data:target,error:targetError}=await supabase.from("course_events").select("id, title, created_by_profile_id").eq("id",courseEventId).eq("status","published").maybeSingle();
  if(targetError) throw new AcademyActionError(503,"Could not verify this item. Please try again.");
  if(!target) throw new AcademyActionError(404,"This item is no longer available. Reload this page.");
  return {supabase,user,target:target as Pick<Tables<"course_events">,"id"|"title"|"created_by_profile_id">};
}
