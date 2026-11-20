import { organisationSectionsEnabled } from "@/lib/profile/organisation-sections";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { TrainingProviderProfileForm } from "@/components/profile/training-provider-profile-form";
import { requireCompletedOnboarding } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { organisationDetailsColumns, organisationDetailsEnabled } from "@/lib/profile/organisation";
import type { Tables } from "@/types/database";

type TrainingProviderRow = Tables<"training_providers">;

export default async function EditTrainingProviderProfilePage() {
  const { profile, user } = await requireCompletedOnboarding();

  if (profile.profile_type !== "training_provider") {
    redirect("/dashboard");
  }

  const supabase = await createSupabaseServerClient();
  const { data: providerProfile, error: entityReadError } = await supabase
    .from("training_providers")
    .select(
      organisationDetailsColumns("id, name, location, description, website_url, contact_email, training_types, logo_url, cover_url"),
    )
    .eq("owner_profile_id", user.id)
    .maybeSingle();

  if (entityReadError) throw new Error("Could not load your organisation profile. Please retry.");

  const provider = providerProfile as TrainingProviderRow | null;
  if (organisationSectionsEnabled() && provider?.id) redirect(`/training-providers/${provider.id}?edit=legacy`);

  return (
    <AppShell auth={{ email: user.email, profileType: profile.profile_type }}>
      <main className="px-torch-16 py-torch-32 torch-wide:px-torch-24 torch-desktop:px-torch-32">
        <section className="mx-auto max-w-5xl">
          <div className="mb-torch-24">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-torch-indigo">
              Training provider profile
            </p>
            <h1 className="mt-torch-12 text-3xl font-bold tracking-normal text-torch-ink">
              Edit training provider profile
            </h1>
            <p className="mt-torch-12 max-w-2xl text-sm leading-torch-1-4 text-torch-muted">
              Keep your training offer structured so welders can understand your courses, location, and certification focus.
            </p>
          </div>

          <div className="rounded-torch-md border border-[var(--torch-border)] bg-white p-torch-20 shadow-weldoo-sm torch-wide:p-torch-24">
            <TrainingProviderProfileForm
              organisationDetailsEnabled={organisationDetailsEnabled()}
              defaultValues={{
                businessTypes: provider?.business_types ?? [],
                currentStatus: provider?.current_status ?? "none",
                contactEmail: provider?.contact_email,
                coverUrl: provider?.cover_url,
                description: provider?.description,
                location: provider?.location,
                logoUrl: provider?.logo_url,
                name: provider?.name ?? profile.display_name,
                trainingTypes: provider?.training_types,
                websiteUrl: provider?.website_url,
              }}
              publicProfileUrl={provider?.id ? `/training-providers/${provider.id}` : null}
            />
          </div>
        </section>
      </main>
    </AppShell>
  );
}
