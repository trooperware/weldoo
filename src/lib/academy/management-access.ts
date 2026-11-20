import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AcademyActionError } from "@/lib/academy/action-access";
import { getOwnedTrainingProviderForAcademy } from "@/lib/academy/provider-management";
import type { Tables } from "@/types/database";

export async function requireAcademyManagement(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new AcademyActionError(401, "Sign in as a training provider to manage courses and events.");
  const viewer = request.headers.get("X-Weldoo-Viewer");
  if (viewer && viewer !== user.id) throw new AcademyActionError(409, "Your session has changed. Reload before saving.");
  const { data, error: profileError } = await supabase.from("profiles")
    .select("id, profile_type, status, onboarding_completed").eq("id", user.id).maybeSingle();
  if (profileError) throw new AcademyActionError(503, "Could not verify your account. Please try again.");
  const profile = data as Pick<Tables<"profiles">, "id" | "profile_type" | "status" | "onboarding_completed"> | null;
  if (!profile || profile.profile_type !== "training_provider" || profile.status !== "active" || !profile.onboarding_completed)
    throw new AcademyActionError(403, "An active, completed training provider account is required.");
  const provider = await getOwnedTrainingProviderForAcademy(supabase, user.id);
  if (!provider) throw new AcademyActionError(403, "Complete your training provider profile before creating courses or events.");
  return { supabase, user, provider };
}
