import { featureEnabled } from "@/lib/features";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

export function networkMutualsEnabled() {
  return featureEnabled("NETWORK_MUTUALS_V21");
}

const memberSchema = z.object({
  profileId: z.uuid(), name: z.string(), headline: z.string().nullable(), avatarUrl: z.string().nullable(),
  company: z.string().nullable().optional(),
  href: z.string().regex(/^\/(professionals|companies|training-providers)\/[0-9a-f-]{36}$/i).nullable(),
});
const resultSchema = z.object({
  counts: z.array(z.object({ profileId: z.uuid(), count: z.number().int().nonnegative() })).max(50),
  members: z.array(memberSchema).max(20),
});
export type MutualConnectionMember = z.infer<typeof memberSchema>;
export type MutualConnectionsPage = { members: MutualConnectionMember[]; page: number; totalCount: number; totalPages: number };

export async function readMutualConnections(supabase: SupabaseClient<Database>, profileIds: string[], detailTarget?: string, page = 1) {
  const args: Database["public"]["Functions"]["network_mutual_connections_v21"]["Args"] = {
    target_profile_ids: [...new Set(profileIds)], detail_target_profile_id: detailTarget ?? undefined, detail_page: page,
  };
  // Match the existing RPC boundary for the hand-maintained Supabase schema.
  const { data, error } = await supabase.rpc("network_mutual_connections_v21" as never, args as never);
  if (error) throw new Error("Could not load mutual connections.");
  const result=resultSchema.parse(data);
  const professionals=result.members.filter(member=>member.href?.startsWith("/professionals/"));
  if(detailTarget && professionals.length){
    const {data: employers,error: employerError}=await supabase.from("professional_profiles")
      .select("profile_id,company_name").in("profile_id",professionals.map(member=>member.profileId));
    if(employerError)throw new Error("Could not load mutual connection employers.");
    const byId=new Map((employers as {profile_id:string;company_name:string}[]).map(row=>[row.profile_id,row.company_name]));
    for(const member of professionals){
      const company=byId.get(member.profileId);
      if(company)member.company=company;
    }
  }
  return result;
}

// Unknown stays null. Neither an unavailable migration nor a failed read means zero.
export async function attachMutualConnectionCounts<T extends { mutualCount?: number | null }>(
  supabase: SupabaseClient<Database>, items: T[], profileId: (item: T) => string,
) {
  if (!networkMutualsEnabled() || !items.length) return;
  for (const item of items) item.mutualCount = null;
  try {
    const result = await readMutualConnections(supabase, items.map(profileId));
    const counts = new Map(result.counts.map((row) => [row.profileId, row.count]));
    for (const item of items) item.mutualCount = counts.get(profileId(item)) ?? null;
  } catch {
    // Keep the directory/invitations usable; the dialog provides a retry.
  }
}
