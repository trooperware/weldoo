import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/types/database";

type MemberProfile = Pick<Tables<"profiles">, "id" | "display_name" | "headline" | "location" | "avatar_url" | "cover_url" | "profile_type">;
type Edge = Pick<Tables<"connections">, "id" | "requester_profile_id" | "recipient_profile_id">;
export type AcceptedMember = MemberProfile & { connectionId: string; href: string | null };
const BATCH_SIZE = 200;

export async function loadMemberIdentities(supabase: SupabaseClient<Database>, ids: string[]) {
  if (!ids.length) return new Map<string, MemberProfile & { href: string | null }>();
  const { data, error } = await supabase.from("profiles")
    .select("id, display_name, headline, location, avatar_url, cover_url, profile_type")
    .in("id", [...new Set(ids)]).eq("status", "active").eq("onboarding_completed", true);
  if (error) throw new Error("Could not load members.");
  const profiles = ((data ?? []) as MemberProfile[]).filter((p) => ["professional", "company", "training_provider"].includes(p.profile_type));
  const companyIds = profiles.filter((p) => p.profile_type === "company").map((p) => p.id);
  const schoolIds = profiles.filter((p) => p.profile_type === "training_provider").map((p) => p.id);
  const entities = await Promise.all([
    companyIds.length ? supabase.from("companies").select("id, owner_profile_id, name, logo_url, cover_url").in("owner_profile_id", companyIds) : Promise.resolve({ data: [], error: null }),
    schoolIds.length ? supabase.from("training_providers").select("id, owner_profile_id, name, logo_url, cover_url").in("owner_profile_id", schoolIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (entities.some((result) => result.error)) throw new Error("Could not load member profiles.");
  type Entity = { id: string; owner_profile_id: string; name: string; logo_url: string | null; cover_url: string | null };
  return new Map(profiles.map((profile) => {
    const candidates = ((entities[profile.profile_type === "company" ? 0 : 1].data ?? []) as Entity[]).filter((e) => e.owner_profile_id === profile.id);
    // An ambiguous organisation still has an account for messaging, but no guessed entity link.
    const entity = profile.profile_type !== "professional" && candidates.length === 1 ? candidates[0] : null;
    return [profile.id, { ...profile, display_name: entity?.name ?? profile.display_name, avatar_url: entity?.logo_url ?? profile.avatar_url, cover_url: entity ? entity.cover_url : profile.cover_url,
      href: profile.profile_type === "professional" ? `/professionals/${profile.id}` : entity ? `/${profile.profile_type === "company" ? "companies" : "training-providers"}/${entity.id}` : null }];
  }));
}

// Filter eligibility before slicing the visible page, including beyond Supabase's
// per-response row limit. The connection table remains protected by participant RLS.
export async function acceptedMembersPage(supabase: SupabaseClient<Database>, ownerId: string, page: number, size: number, query = "") {
  const wanted = page * size + 1;
  const members: AcceptedMember[] = [];
  const seen = new Set<string>();
  const search = query.trim().toLowerCase();
  for (let offset = 0; members.length < wanted; offset += BATCH_SIZE) {
    const { data, error } = await supabase.from("connections").select("id, requester_profile_id, recipient_profile_id")
      .eq("status", "accepted").or(`requester_profile_id.eq.${ownerId},recipient_profile_id.eq.${ownerId}`)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + BATCH_SIZE - 1);
    if (error) throw new Error("Could not load connections.");
    const edges = (data ?? []) as Edge[];
    const otherId = (edge: Edge) => edge.requester_profile_id === ownerId ? edge.recipient_profile_id : edge.requester_profile_id;
    const profiles = await loadMemberIdentities(supabase, edges.map(otherId));
    for (const edge of edges) {
      const profile = profiles.get(otherId(edge));
      if (!profile || profile.id === ownerId || seen.has(profile.id)) continue;
      seen.add(profile.id);
      if (search && !`${profile.display_name} ${profile.headline ?? ""}`.toLowerCase().includes(search)) continue;
      members.push({ ...profile, connectionId: edge.id });
      if (members.length === wanted) break;
    }
    if (edges.length < BATCH_SIZE) break;
  }
  return { members: members.slice((page - 1) * size, page * size), hasMore: members.length > page * size };
}

export async function acceptedMember(supabase: SupabaseClient<Database>, ownerId: string, targetId: string): Promise<AcceptedMember | null> {
  if (ownerId === targetId) return null;
  const { data, error } = await supabase.from("connections").select("id, requester_profile_id, recipient_profile_id").eq("status", "accepted")
    .or(`and(requester_profile_id.eq.${ownerId},recipient_profile_id.eq.${targetId}),and(requester_profile_id.eq.${targetId},recipient_profile_id.eq.${ownerId})`)
    .limit(1).maybeSingle();
  if (error) throw new Error("Could not verify this connection.");
  if (!data) return null;
  const profile = (await loadMemberIdentities(supabase, [targetId])).get(targetId);
  return profile ? { ...profile, connectionId: (data as Edge).id } : null;
}

export async function acceptedTargetIds(supabase: SupabaseClient<Database>, ownerId: string, targets: string[]) {
  const accepted = new Set<string>();
  const ids = [...new Set(targets)].filter((id) => id !== ownerId);
  for (let offset = 0; offset < ids.length; offset += BATCH_SIZE) {
    const chunk = ids.slice(offset, offset + BATCH_SIZE).join(",");
    const { data, error } = await supabase.from("connections").select("requester_profile_id, recipient_profile_id").eq("status", "accepted")
      .or(`and(requester_profile_id.eq.${ownerId},recipient_profile_id.in.(${chunk})),and(recipient_profile_id.eq.${ownerId},requester_profile_id.in.(${chunk}))`);
    if (error) throw new Error("Could not verify connections.");
    for (const edge of (data ?? []) as Edge[]) accepted.add(edge.requester_profile_id === ownerId ? edge.recipient_profile_id : edge.requester_profile_id);
  }
  return accepted;
}
