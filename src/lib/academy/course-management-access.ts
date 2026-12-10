import {createSupabaseServerClient} from '@/lib/supabase/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/types/database';
import {AcademyActionError} from './action-access';
export async function getOwnedOrganisation(supabase:SupabaseClient<Database>, profileId:string, profileType:'company'|'training_provider'){
 const {data,error}=await supabase.from(profileType==='company'?'companies':'training_providers').select('id,name,location').eq('owner_profile_id',profileId).maybeSingle();
 if(error)throw new AcademyActionError(503,'Could not verify your organisation.');
 return data as {id:string;name:string;location:string|null}|null;
}

export async function requireCourseManagement(request:Request){
 const supabase=await createSupabaseServerClient(),{data:{user},error}=await supabase.auth.getUser();
 if(error||!user)throw new AcademyActionError(401,'Sign in to manage your organisation’s courses and events.');
 const expected=request.headers.get('X-Weldoo-Viewer');if(expected&&expected!==user.id)throw new AcademyActionError(409,'Your session has changed. Reload before saving.');
 const {data:profile,error:profileError}=await supabase.from('profiles').select('profile_type,status,onboarding_completed').eq('id',user.id).maybeSingle();
 if(profileError)throw new AcademyActionError(503,'Could not verify your account.');
 const p=profile as {profile_type:string;status:string;onboarding_completed:boolean}|null;
 if(!p||p.status!=='active'||!p.onboarding_completed||(p.profile_type!=='company'&&p.profile_type!=='training_provider'))throw new AcademyActionError(403,'An active Company or School profile is required.');
 const organisation=await getOwnedOrganisation(supabase,user.id,p.profile_type);
 if(!organisation)throw new AcademyActionError(403,'Complete your organisation profile first.');
 const ownerColumn=p.profile_type==='company'?'company_id' as const:'training_provider_id' as const;
 return {supabase,user,profileType:p.profile_type,organisation,ownerColumn};
}
