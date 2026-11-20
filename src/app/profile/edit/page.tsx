import { profileSectionsEnabled } from "@/lib/profile/sections";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { ProfessionalProfileForm } from "@/components/profile/professional-profile-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "@/lib/auth/session";
import type { Tables } from "@/types/database";
import { mergeSavedSkills, professionalDetailsColumns, professionalSkillsEnabled } from "@/lib/profile/skills";

type ProfessionalProfileRow = Tables<"professional_profiles">;

export default async function EditProfilePage() {
  const { profile, user } = await requireCompletedOnboarding();

  if (profile.profile_type !== "professional") {
    redirect("/dashboard");
  }

  if (profileSectionsEnabled()) redirect(`/professionals/${user.id}?edit=profile`);

  const supabase = await createSupabaseServerClient();
  const { data: baseProfile, error: baseReadError } = await supabase
    .from("profiles")
    .select("display_name, headline, bio, location, website_url, avatar_url, cover_url")
    .eq("id", user.id)
    .maybeSingle();

  if (baseReadError || !baseProfile) throw new Error("Could not load your profile. Please retry.");

  const { data: professionalProfile, error: professionalReadError } = await supabase
    .from("professional_profiles")
    .select(
      professionalDetailsColumns(),
    )
    .eq("profile_id", user.id)
    .maybeSingle();

  if (professionalReadError) throw new Error("Could not load your professional profile. Please retry.");

  const professional = professionalProfile as ProfessionalProfileRow | null;
  const base = baseProfile as {
    avatar_url: string | null;
    bio: string | null;
    cover_url: string | null;
    display_name: string;
    headline: string | null;
    location: string | null;
    website_url: string | null;
  } | null;

  return (
    <AppShell auth={{ email: user.email, profileType: profile.profile_type }}>
      <main className="px-torch-16 py-torch-32 torch-wide:px-torch-24 torch-desktop:px-torch-32">
        <section className="mx-auto max-w-5xl">
          <div className="mb-torch-24">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-torch-indigo">
              Professional profile
            </p>
            <h1 className="mt-torch-12 text-3xl font-bold tracking-normal text-torch-ink">
              Edit professional profile
            </h1>
            <p className="mt-torch-12 max-w-2xl text-sm leading-torch-1-4 text-torch-muted">
              {professionalSkillsEnabled() ? "Choose your professional roles, skills, and availability." : "Update your welding skills and availability."}
            </p>
          </div>

          <div className="rounded-torch-md border border-[var(--torch-border)] bg-white p-torch-20 shadow-weldoo-sm torch-wide:p-torch-24">
            <ProfessionalProfileForm
              structuredSkillsEnabled={professionalSkillsEnabled()}
              defaultValues={{
                avatarUrl: base?.avatar_url,
                availability: professional?.availability ?? "open_to_opportunities",
                bio: base?.bio,
                certifications: professional?.certifications,
                coverUrl: base?.cover_url,
                displayName: base?.display_name ?? profile.display_name,
                headline: base?.headline,
                location: base?.location,
                materials: professional?.materials,
                positions: professional?.positions,
                professionalRoles: professional?.professional_roles ?? [],
                skillDeclarations: mergeSavedSkills(professional?.skill_declarations, professional ?? {}),
                travelAvailability: professional?.travel_availability,
                websiteUrl: base?.website_url,
                weldingProcesses: professional?.welding_processes,
                workPreferences: professional?.work_preferences,
                yearsExperience: professional?.years_experience,
              }}
              publicProfileUrl={`/professionals/${user.id}`}
            />
          </div>
        </section>
      </main>
    </AppShell>
  );
}
