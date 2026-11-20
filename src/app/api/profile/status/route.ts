import { NextResponse } from "next/server";
import { z } from "zod";
import { profileStatusEnabled } from "@/lib/profile/status";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Tables } from "@/types/database";
const headers = { "Cache-Control": "private, no-store" };
const fail = (message: string, status: number) => NextResponse.json({status:"error",message},{status,headers});
export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {data:{user},error:authError} = await supabase.auth.getUser();
    if (!user || authError) return fail("Sign in to update your status.",401);
    const {data,error} = await supabase.from("profiles").select("profile_type, status, onboarding_completed").eq("id",user.id).maybeSingle();
    if (error) return fail("Could not verify your profile.",503);
    const profile = data as Pick<Tables<"profiles">,"profile_type"|"status"|"onboarding_completed"> | null;
    if (!profile || profile.status!=="active" || !profile.onboarding_completed || !["professional","company","training_provider"].includes(profile.profile_type)) return fail("An active, complete profile is required.",403);
    let body: unknown; try { body = await request.json(); } catch { return fail("Choose a valid status.",400); }
    const parsed = z.object({status:z.enum(["none","open_to_work","hiring"])}).strict().safeParse(body);
    if (!parsed.success || (profile.profile_type!=="professional" && parsed.data.status==="open_to_work")) return fail("Choose a valid status for your profile.",400);
    if (!profileStatusEnabled()) return fail("Status saving requires the profile update to be enabled. Your current status has not changed.",409);
    const args: Database["public"]["Functions"]["save_profile_status_v23"]["Args"] = {selected_status:parsed.data.status};
    const {data:saved,error:saveError} = await supabase.rpc("save_profile_status_v23",args as never);
    if (saveError || !saved) return fail("Could not save your status. Please retry.",503);
    return NextResponse.json({status:"success",currentStatus:parsed.data.status},{headers});
  } catch { return fail("Status saving could not be confirmed. Reload your profile before trying again.",503); }
}
