import { profileStatusColumns, profileStatusEnabled, savedProfileStatus } from "@/lib/profile/status";
import { profileCoverColumns, savedCoverPosition } from "@/lib/profile/cover";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/types/database";
import { organisationDetailsEnabled } from "@/lib/profile/organisation";
import type { getAppShellIdentity } from "@/lib/auth/session";

export type HomeProfileStatus = "open_to_work" | "hiring" | null;

type Auth = NonNullable<Awaited<ReturnType<typeof getAppShellIdentity>>>;
export async function getHomeProfileIdentity(supabase: SupabaseClient<Database>, auth: Auth) {
  const fallback = { name: auth.displayName, avatar: auth.avatarUrl, cover: null as string | null, coverPosition: savedCoverPosition(), location: auth.location, href: auth.publicProfileHref, currentStatus: null as HomeProfileStatus };
  if (auth.profileType === "company" || auth.profileType === "training_provider") {
    const table = auth.profileType === "company" ? "companies" : "training_providers";
    const { data, error } = await supabase.from(table).select(profileCoverColumns(profileStatusColumns("id, name, logo_url, cover_url, location" + (organisationDetailsEnabled() ? ", current_status" : "")))).eq("owner_profile_id", auth.profileId).maybeSingle();
    if (error || !data) return fallback;
    const entity = data as Pick<Tables<"companies">, "id" | "name" | "logo_url" | "cover_url" | "location" | "cover_position_x" | "cover_position_y"> & { current_status?: "none" | "hiring" };
    return { name: entity.name.trim() || fallback.name, avatar: entity.logo_url ?? fallback.avatar, cover: entity.cover_url, coverPosition: savedCoverPosition(entity), location: entity.location?.trim() || fallback.location, href: `/${table === "companies" ? "companies" : "training-providers"}/${entity.id}`, currentStatus: (profileStatusEnabled() || organisationDetailsEnabled()) && entity.current_status === "hiring" ? "hiring" as const : null };
  }
  const [cover, professional] = await Promise.all([
    supabase.from("profiles").select(profileCoverColumns("cover_url")).eq("id", auth.profileId).maybeSingle(),
    auth.profileType === "professional"
      ? supabase.from("professional_profiles").select(profileStatusColumns("availability")).eq("profile_id", auth.profileId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  const availability = professional.data as Pick<Tables<"professional_profiles">, "availability" | "current_status"> | null;
  return {
    ...fallback,
    cover: cover.error ? null : (cover.data as Pick<Tables<"profiles">, "cover_url"> | null)?.cover_url ?? null,
    coverPosition: cover.error ? savedCoverPosition() : savedCoverPosition(cover.data as { cover_position_x?: number; cover_position_y?: number } | null),
    currentStatus: professional.error ? null : (() => { const status = savedProfileStatus(profileStatusEnabled() ? availability?.current_status : undefined, availability?.availability); return status === "none" ? null : status; })(),
  };
}
