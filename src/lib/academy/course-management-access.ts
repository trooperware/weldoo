import {createSupabaseServerClient} from '@/lib/supabase/server';
import {AcademyActionError} from './action-access';
export async function requireCourseManagement(request:Request){
 const supabase=await createSupabaseServerClient(),{data:{user},error}=await supabase.auth.getUser();
 if(error||!user)throw new AcademyActionError(401,'Sign in to manage your courses.');
 const expected=request.headers.get('X-Weldoo-Viewer');if(expected&&expected!==user.id)throw new AcademyActionError(409,'Your session has changed. Reload before saving.');
 const {data:profile,error:profileError}=await supabase.from('profiles').select('profile_type,status,onboarding_completed').eq('id',user.id).maybeSingle();
 if(profileError)throw new AcademyActionError(503,'Could not verify your account.');
 const p=profile as {profile_type:string;status:string;onboarding_completed:boolean}|null;
 if(!p||p.status!=='active'||!p.onboarding_completed||!['company','training_provider'].includes(p.profile_type))throw new AcademyActionError(403,'An active Company or School profile is required.');
 const {data:organisation,error:orgError}=await supabase.from(p.profile_type==='company'?'companies':'training_providers').select('id,name').eq('owner_profile_id',user.id).maybeSingle();
 if(orgError)throw new AcademyActionError(503,'Could not verify your organisation.');
 if(!organisation)throw new AcademyActionError(403,'Complete your organisation profile first.');
 return {supabase,user,profileType:p.profile_type,organisation:organisation as {id:string;name:string}};
}
