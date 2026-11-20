import { organisationSectionsEnabled } from "@/lib/profile/organisation-sections";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { CompanyProfileForm } from "@/components/profile/company-profile-form";
import { requireCompletedOnboarding } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { organisationDetailsColumns, organisationDetailsEnabled } from "@/lib/profile/organisation";
import type { Tables } from "@/types/database";

type CompanyRow = Tables<"companies">;

export default async function EditCompanyProfilePage() {
  const { profile, user } = await requireCompletedOnboarding();

  if (profile.profile_type !== "company") {
    redirect("/dashboard");
  }

  const supabase = await createSupabaseServerClient();
  const { data: companyProfile, error: entityReadError } = await supabase
    .from("companies")
    .select(
      organisationDetailsColumns("id, name, sector, company_size, location, description, website_url, contact_email, logo_url, cover_url"),
    )
    .eq("owner_profile_id", user.id)
    .maybeSingle();

  if (entityReadError) throw new Error("Could not load your organisation profile. Please retry.");

  const company = companyProfile as CompanyRow | null;
  if (organisationSectionsEnabled() && company?.id) redirect(`/companies/${company.id}?edit=legacy`);

  return (
    <AppShell auth={{ email: user.email, profileType: profile.profile_type }}>
      <main className="px-torch-16 py-torch-32 torch-wide:px-torch-24 torch-desktop:px-torch-32">
        <section className="mx-auto max-w-5xl">
          <div className="mb-torch-24">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-torch-indigo">
              Company profile
            </p>
            <h1 className="mt-torch-12 text-3xl font-bold tracking-normal text-torch-ink">
              Edit company profile
            </h1>
            <p className="mt-torch-12 max-w-2xl text-sm leading-torch-1-4 text-torch-muted">
              Keep your company profile structured so welders can understand your sector, location, and future opportunities.
            </p>
          </div>

          <div className="rounded-torch-md border border-[var(--torch-border)] bg-white p-torch-20 shadow-weldoo-sm torch-wide:p-torch-24">
            <CompanyProfileForm
              organisationDetailsEnabled={organisationDetailsEnabled()}
              defaultValues={{
                businessTypes: company?.business_types ?? [],
                currentStatus: company?.current_status ?? "none",
                companySize: company?.company_size,
                contactEmail: company?.contact_email,
                coverUrl: company?.cover_url,
                description: company?.description,
                location: company?.location,
                logoUrl: company?.logo_url,
                name: company?.name ?? profile.display_name,
                sector: company?.sector,
                websiteUrl: company?.website_url,
              }}
              publicProfileUrl={company?.id ? `/companies/${company.id}` : null}
            />
          </div>
        </section>
      </main>
    </AppShell>
  );
}
