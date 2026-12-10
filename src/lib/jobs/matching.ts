import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database,Tables} from '@/types/database';
import {mergeSavedSkills} from '@/lib/profile/skills';
import {jobRequirementsForForm} from './form-v23';

type Candidate = Pick<Tables<'professional_profiles'>,'professional_roles'|'skill_declarations'|'years_experience'|'materials'|'welding_processes'|'positions'> & {languages:string[]};
type Requirements = Pick<Tables<'jobs'>,'professional_roles'|'skill_requirements'|'materials'|'welding_processes'|'welder_types'|'welding_positions'|'inspection_methods'|'minimum_years'|'ideal_years'|'required_languages'>;
export function matchLevel(total:number){
  if(total>=90)return 'Excellent Match';
  if(total>=75)return 'Strong Match';
  if(total>=60)return 'Good Match';
  if(total>=20)return 'Low Match';
  return 'Can’t evaluate';
}
export type JobMatch={total:number;level:ReturnType<typeof matchLevel>;skills:number;experience:number;languages:number};
export function calculateMatch(person:Candidate,job:Requirements):JobMatch{
  let skills=0, experience=0, languages=0;
  if(job.professional_roles.length && person.years_experience != null && person.languages.length){
    if(job.professional_roles.some(role=>person.professional_roles.includes(role))){
      const required=jobRequirementsForForm(job).filter(item=>item.skill);
      const known=mergeSavedSkills(person.skill_declarations,person).filter(item=>item.skill);
      const hits=required.filter(item=>known.some(skill=>skill.group===item.group&&skill.value===item.value)).length;
      skills=30;
      if(required.length)skills+=30*hits/required.length;
      else if(!job.skill_requirements?.length)skills+=15;
    }
    const years=person.years_experience;
    if(job.minimum_years!==null||job.ideal_years!==null){
      const minimum=job.minimum_years??0;
      if(years>=(job.ideal_years??minimum))experience=25;
      else if(years>=minimum)experience=17.5;
      else if(years>=minimum*0.7)experience=10;
    }else{
      experience=years>=10?25:years>=5?20:years>=2?15:8;
    }
    const requested=job.required_languages??['English'];
    const spoken=new Set(person.languages.map(value=>value.toLowerCase()));
    languages=requested.length?15*requested.filter(value=>spoken.has(value.toLowerCase())).length/requested.length:15;
  }
  const total=Math.round(skills+experience+languages);
  return {total,level:matchLevel(total),skills:Math.round(skills),experience:Math.round(experience),languages:Math.round(languages)};
}


export async function readJobMatches(db:SupabaseClient<Database>,viewer:{profileType:string|null;profileId:string|null}|null|undefined,ids:string[]){
  const matches=new Map<string,JobMatch>();
  if(viewer?.profileType!=='professional'||!viewer.profileId||!ids.length)return matches;
  if(process.env.WELDOO_FREEMIUM_V29_ENABLED==="true"){const {data,error}=await db.rpc("is_freemium_v29");if(error)throw error;if(data)return matches;}
  const [profile,identity,jobs]=await Promise.all([
    db.from('professional_profiles').select('professional_roles,skill_declarations,years_experience,materials,welding_processes,positions').eq('profile_id',viewer.profileId).maybeSingle(),
    db.from('professional_identity').select('languages').eq('profile_id',viewer.profileId).maybeSingle(),
    db.from('jobs').select('id,professional_roles,skill_requirements,materials,welding_processes,welder_types,welding_positions,inspection_methods,minimum_years,ideal_years,required_languages').in('id',[...new Set(ids)]),
  ]);
  if(profile.error||identity.error||jobs.error)throw new Error('Could not load job matching. Please retry.');
  const candidate=(profile.data as Omit<Candidate,'languages'>|null)??{professional_roles:[],skill_declarations:[],years_experience:null,materials:[],welding_processes:[],positions:[]};
  for(const job of jobs.data as (Requirements&{id:string})[]){
    matches.set(job.id,calculateMatch({...candidate,languages:(identity.data as {languages:string[]}|null)?.languages??[]},job));
  }
  return matches;
}
