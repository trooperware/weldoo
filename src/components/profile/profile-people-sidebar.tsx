import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getNetworkDirectoryPage } from "@/lib/network/queries";
import { ConnectionActionButton } from "@/components/network/connection-action-button";
import { PublicProfileImage } from "@/components/profile/public-profile-image";

export async function ProfilePeopleSidebar({supabase,viewerId,targetId}:{supabase:SupabaseClient<Database>;viewerId?:string;targetId:string}){
 let people:Awaited<ReturnType<typeof getNetworkDirectoryPage>>['items']=[];
 let failed=false;
 try{const result=await getNetworkDirectoryPage(supabase,1,{type:'professional'},viewerId);people=result.items.filter(person=>person.targetProfileId!==targetId).slice(0,4);}catch{failed=true;}
 return <aside aria-label="People you may know" className="min-w-0 self-start torch-desktop:sticky torch-desktop:top-20"><section className="rounded-2xl border border-weldoo-border-light bg-white p-torch-16 shadow-weldoo-sm"><h2 className="mb-torch-4 text-size-body font-bold text-weldoo-ink">People you may know</h2>
  {people.map(person=><div className="flex items-start gap-torch-10 border-b border-[var(--torch-bg2)] py-torch-10" key={person.id}><span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-ocean text-size-meta font-bold text-white"><PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" src={person.avatarUrl} fallback={person.initials}/></span><div className="min-w-0 flex-1"><p className="truncate text-size-body font-semibold text-weldoo-ink">{person.name}</p><p className="mb-torch-8 mt-torch-2 truncate text-size-meta leading-torch-1-4 text-weldoo-slate">{person.description}</p><div className="[&_button]:mt-0 [&_button]:min-h-8 [&_button]:w-auto [&_button]:px-torch-14"><ConnectionActionButton item={person} recipientAvatarUrl={person.avatarUrl} recipientInitials={person.initials} recipientName={person.name} recipientRole={person.description}/></div></div></div>)}
  {failed?<p className="py-torch-12 text-xs text-weldoo-muted" role="status">People could not be loaded.</p>:null}
  <Link prefetch={false} className="mt-torch-8 flex min-h-[34px] items-center justify-center rounded-lg border-[1.5px] border-weldoo-border-light text-size-meta font-semibold text-weldoo-indigo" href="/network">View all</Link>
 </section></aside>;
}
