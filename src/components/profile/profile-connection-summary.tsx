import { getOwnProfileConnectionCount } from "@/lib/profile/connection-count";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { MutualConnectionsButton } from "@/components/network/mutual-connections-button";
import { networkMutualsEnabled, readMutualConnections } from "@/lib/network/mutual-connections";

export async function ProfileConnectionSummary({supabase,viewerId,targetId,name}:{supabase:SupabaseClient<Database>;viewerId?:string;targetId:string;name:string}){
 if(!viewerId)return null;
 if(viewerId===targetId){
  const count=await getOwnProfileConnectionCount(supabase,targetId);
  return <span className="text-size-ui font-semibold text-weldoo-indigo">{count===null?'—':count.toLocaleString('en')} {count===1?'connection':'connections'}</span>;
 }
 if(!networkMutualsEnabled())return null;
 let count:number|null=null;
 try{const result=await readMutualConnections(supabase,[targetId]);count=result.counts.find(row=>row.profileId===targetId)?.count??null;}catch{}
 return <MutualConnectionsButton count={count} profileId={targetId} name={name}/>;
}
