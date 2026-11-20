import Link from 'next/link';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/types/database';
import {getOwnProfileTabData,type OwnProfileTabData} from '@/lib/profile/own-tab-queries';
import {PublicProfileSectionCard} from './public-profile-layout';
import {CompletedCoursesInfo} from './profile-completed-courses-info';
export async function ProfileCompletedCourses({supabase,ownerId}:{supabase:SupabaseClient<Database>;ownerId:string}){
 const completed:OwnProfileTabData['sections'][number]['items']=[];
 for(let page=1;;page++){
 const data=await getOwnProfileTabData(supabase,ownerId,'professional',{tab:'courses',pages:{enrolled:page}});
 const enrolled=data?.sections.find(s=>s.key==='enrolled');if(!enrolled)break;
 completed.push(...enrolled.items.filter(i=>i.status==='Completed'));if(!enrolled.hasMore)break;
 }
 return <PublicProfileSectionCard title="Courses completed on Weldoo" action={<CompletedCoursesInfo titles={completed.map(c=>c.title)}/>}><div className="divide-y divide-weldoo-border-light">{completed.map(c=><div key={c.id} className="flex items-center gap-torch-12 py-torch-16"><span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-weldoo-indigo text-xs font-bold text-white">{c.title.slice(0,3).toUpperCase()}</span><div className="min-w-0 flex-1"><Link href={c.href??'/academy'} className="text-sm font-bold hover:text-weldoo-indigo">{c.title}</Link><p className="mt-torch-4 text-xs text-weldoo-muted">{[c.courseType==='online_course'?'Online training':c.courseType==='webinar'?'Webinar':c.courseType==='in_person_course'?'In-person training':null,c.duration,c.completedAt?`Completed ${new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(c.completedAt))}`:null].filter(Boolean).join(' · ')}</p></div><span className="shrink-0 rounded-full bg-green-50 px-torch-10 py-torch-4 text-size-badge font-semibold text-green-700">✓ Completed</span></div>)}</div></PublicProfileSectionCard>;
}
