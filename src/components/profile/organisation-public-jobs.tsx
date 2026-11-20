import Link from 'next/link';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database, Tables} from '@/types/database';
import type {getAppShellAuth} from '@/lib/auth/session';
import {getPublishedJobById} from '@/lib/jobs/queries';
import {getApplicationForCurrentUser,getSavedJobForCurrentUser} from '@/lib/jobs/applications';
import {JobDetailPanel} from '@/components/jobs/job-detail-panel';
import {JobMobileDetail} from '@/components/jobs/job-mobile-detail';
export async function organisationPublicJobs(db:SupabaseClient<Database>,id:string,school=false,page=1){
 const {data,count,error}=await db.from('jobs').select('id,title,location,created_at',{count:'exact'}).eq(school?'training_provider_id':'company_id',id).eq('status','published').order('published_at',{ascending:false}).order('id').range((page-1)*20,page*20-1);
 if(error)throw new Error('Could not load published organisation jobs.');return {items:(data??[]) as Pick<Tables<'jobs'>,'id'|'title'|'location'|'created_at'>[],count:count??0,page};
}
export async function OrganisationPublicJobs({db,listing,baseHref,selectedId,auth}:{db:SupabaseClient<Database>;listing:Awaited<ReturnType<typeof organisationPublicJobs>>;baseHref:string;selectedId?:string;auth:Awaited<ReturnType<typeof getAppShellAuth>>}){
 const pageHref=baseHref+(listing.page>1?`&createdJobsPage=${listing.page}`:'');
 const chosen=listing.items.find(item=>item.id===selectedId)??listing.items[0];
 const job=chosen?await getPublishedJobById(db,chosen.id):null;
 const [application,saved]=await Promise.all([job&&auth?.profileType==='professional'?getApplicationForCurrentUser(db,job.id,auth.profileId):null,job&&auth?.profileId?getSavedJobForCurrentUser(db,job.id,auth.profileId):null]);
 const panel=<JobDetailPanel job={job} auth={auth} application={application} isSaved={Boolean(saved)}/>;
 return <section aria-label="Published jobs"><div className="grid overflow-hidden rounded-torch-lg border border-torch-borderl bg-white torch-wide:grid-cols-[40%_60%]"><div>{listing.items.map(item=><Link prefetch={false} key={item.id} href={`${pageHref}&job=${item.id}`} scroll={false} aria-current={chosen?.id===item.id?'true':undefined} className={`block border-b border-torch-borderl p-torch-16 hover:bg-torch-bg ${chosen?.id===item.id?'torch-wide:bg-torch-indigo-tint':''}`}><h2 className="text-size-body font-bold">{item.title}</h2><p className="mt-torch-4 text-size-ui text-torch-muted">{item.location}</p></Link>)}</div><div className="hidden torch-wide:block">{panel}</div></div>{selectedId&&job?<JobMobileDetail returnHref={pageHref}>{panel}</JobMobileDetail>:null}{listing.count>20?<nav aria-label="Organisation jobs pages" className="flex justify-between gap-torch-16 p-torch-16">{listing.page>1?<Link prefetch={false} href={`${baseHref}&createdJobsPage=${listing.page-1}`}>Previous</Link>:<span/>}{listing.page*20<listing.count?<Link prefetch={false} href={`${baseHref}&createdJobsPage=${listing.page+1}`}>Next</Link>:null}</nav>:null}</section>;
}
