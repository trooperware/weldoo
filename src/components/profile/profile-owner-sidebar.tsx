import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ProfileCompleteness } from "@/lib/profile/completeness";
import { getOwnProfileConnectionCount } from "@/lib/profile/connection-count";
export function ProfileOwnerSidebarContent({connections,completeness}:{connections:number|null;completeness:ProfileCompleteness}){
 const metrics=[["Profile views","—"],["Search appearances","—"],["Connections",connections===null?"—":connections.toLocaleString("en")],["Post views","—"]];
 const steps:[keyof ProfileCompleteness,string][]=[["photo","Add a profile photo"],["experience","Describe your experience"],["certifications","Add certifications"],["availability","Set your availability"]];
 return <aside aria-label="Your profile activity" className="min-w-0 space-y-torch-16 self-start torch-desktop:sticky torch-desktop:top-20">
  <section className="rounded-torch-lg border border-weldoo-border-light bg-white px-torch-16 py-torch-16 shadow-weldoo-sm"><h2 className="mb-torch-12 text-size-body font-bold text-weldoo-ink">Your activity</h2><dl>{metrics.map(([label,value])=><div className="flex items-center justify-between gap-torch-12 border-b border-weldoo-border-light py-torch-8 last:border-0" key={label}><dt className="text-[13px] text-weldoo-muted">{label}</dt><dd className="text-sm font-bold text-weldoo-ink">{value}</dd></div>)}</dl></section>
  <section className="rounded-torch-lg border border-weldoo-border-light bg-white px-torch-16 py-torch-20 shadow-weldoo-sm"><h2 className="mb-torch-4 text-size-body font-bold text-weldoo-ink">Complete your profile</h2><p className="mb-torch-14 text-size-caption text-weldoo-muted">A complete profile gets more visibility</p><ul className="space-y-torch-10">{steps.map(([key,label])=><li className="flex items-center gap-torch-10" key={key}><span aria-label={completeness[key]?"Completed":"Not completed"} className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-full "+(completeness[key]?"bg-weldoo-indigo":"border-2 border-weldoo-border-light")}>{completeness[key]?<svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="m20 6-11 11-5-5"/></svg>:null}</span><span className={"text-size-meta font-semibold "+(completeness[key]?"text-weldoo-muted line-through":"text-weldoo-ink")}>{label}</span></li>)}</ul></section>
 </aside>;
}
export async function ProfileOwnerSidebar({supabase,profileId,completeness}:{supabase:SupabaseClient<Database>;profileId:string;completeness:ProfileCompleteness}){
 const count=await getOwnProfileConnectionCount(supabase,profileId);
 return <ProfileOwnerSidebarContent connections={count} completeness={completeness}/>;
}
