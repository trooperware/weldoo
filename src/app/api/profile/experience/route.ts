import { NextResponse } from "next/server";
import { experienceSchema, profileExperienceEnabled } from "@/lib/profile/experience";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Tables } from "@/types/database";
const headers={"Cache-Control":"private, no-store"};
const fail=(message:string,status:number)=>NextResponse.json({status:"error",message},{status,headers});
export async function POST(request:Request){
 try{
  const supabase=await createSupabaseServerClient();const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)return fail("Sign in to edit your experience.",401);
  const {data,error}=await supabase.from('profiles').select('profile_type, status, onboarding_completed').eq('id',user.id).maybeSingle();
  if(error)return fail("Could not verify your profile.",503);
  const profile=data as Pick<Tables<'profiles'>,'profile_type'|'status'|'onboarding_completed'>|null;
  if(!profile||profile.profile_type!=='professional'||profile.status!=='active'||!profile.onboarding_completed)return fail("An active professional profile is required.",403);
  if(!profileExperienceEnabled())return fail("Experience saving requires the profile update to be enabled. Your changes are still available.",409);
  if(Number(request.headers.get('content-length'))>300000)return fail("Your experience entries are too large.",413);
  let body:unknown;try{body=await request.json();}catch{return fail("Check your experience entries.",400);}
  const parsed=experienceSchema.safeParse(body);if(!parsed.success)return fail("Check your entries: up to 50 experiences, 160 characters for role/company, 120 for period and 4,000 for description.",400);
  const args:Database['public']['Functions']['save_profile_experience_v23']['Args']={entries:parsed.data};
  const {data:saved,error:saveError}=await supabase.rpc('save_profile_experience_v23',args as never);
  if(saveError||!saved)return fail("Could not save your experience. Your changes are still available.",503);
  return NextResponse.json({status:"success",entries:parsed.data},{headers});
 }catch{return fail("Saving could not be confirmed. Reopen your profile to check it before trying again.",503);}
}
