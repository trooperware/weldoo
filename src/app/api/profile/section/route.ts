import { isSameOrigin } from "@/lib/request-origin";
import {NextResponse} from 'next/server';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {profileSectionSchema,profileSectionsEnabled} from '@/lib/profile/sections';
export async function POST(request:Request){
 const fail=(message:string,status:number)=>NextResponse.json({status:'error',message},{status});
 if(!profileSectionsEnabled())return fail('Profile sections are not available yet.',409);
 if(!isSameOrigin(request))return fail('Invalid origin.',403);
 try{
 const parsed=profileSectionSchema.safeParse(await request.json());if(!parsed.success)return fail('Review the fields and try again.',400);
 const supabase=await createSupabaseServerClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return fail('Sign in to edit your profile.',401);
 const {error}=await supabase.rpc((['about','identity'].includes(parsed.data.section) ? 'save_professional_identity_v28' : 'save_profile_section_v23') as never,parsed.data as never);
 if(error)return fail('Could not save this section. Your changes have not been saved.',400);
 return NextResponse.json({status:'success'},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail('Saving could not be confirmed. Reopen your profile before trying again.',503);}
}
