import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
export const getOwnProfileConnectionCount = cache(async (supabase:SupabaseClient<Database>, profileId:string):Promise<number|null> => {
  try {
    const result=await supabase.from("connections").select("id",{count:"exact",head:true})
      .eq("status","accepted").or("requester_profile_id.eq."+profileId+",recipient_profile_id.eq."+profileId);
    return result.error ? null : result.count;
  } catch { return null; }
});
