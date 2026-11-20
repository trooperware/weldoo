import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { LinkedInImportReview } from "@/components/settings/linkedin-import-review";
import { AutoDismissNotice, FormError } from "@/components/ui";
import {
  getLinkedInProfileImport,
  hasLinkedInIdentity,
} from "@/lib/auth/linkedin-profile-import";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

type LinkedInImportPageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
    status?: string;
  }>;
};

function getErrorMessage(error?: string, message?: string) {
  if (!error) return null;

  if (message) return message;

  if (error === "oauth_callback") {
    return "LinkedIn connection could not be completed.";
  }

  if (error === "link_start") {
    return "LinkedIn connection could not be started.";
  }

  return "LinkedIn import could not be completed.";
}

export default async function LinkedInImportPage({
  searchParams,
}: LinkedInImportPageProps) {
  const [{ error, message, status }, { profile, user }, appShellAuth] = await Promise.all([
    searchParams,
    requireCompletedOnboarding(),
    getAppShellAuth(),
  ]);
  const isConnected = hasLinkedInIdentity(user);
  const importedProfile = getLinkedInProfileImport(user);
  const errorMessage = getErrorMessage(error, message);
  const supabase = await createSupabaseServerClient();
  const [baseProfileResult, professionalProfileResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("avatar_url, bio, display_name, headline, location, website_url")
      .eq("id", user.id)
      .maybeSingle(),
    profile.profile_type === "professional"
      ? supabase
          .from("professional_profiles")
          .select("years_experience")
          .eq("profile_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const currentBaseProfile = baseProfileResult.data as Pick<
    Tables<"profiles">,
    "avatar_url" | "bio" | "display_name" | "headline" | "location" | "website_url"
  > | null;
  const currentProfessionalProfile = professionalProfileResult.data as Pick<
    Tables<"professional_profiles">,
    "years_experience"
  > | null;

  return (
    <AppShell auth={appShellAuth}>
      <main className="px-torch-16 py-torch-32 torch-wide:px-torch-24 torch-desktop:px-torch-32">
        <section className="mx-auto max-w-[960px]">
          <div className="mb-torch-20">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-weldoo-indigo">
              Account
            </p>
            <h1 className="mt-torch-8 text-3xl font-bold tracking-[-0.02em] text-weldoo-ink">
              LinkedIn profile import
            </h1>
            <p className="mt-torch-8 max-w-2xl text-sm leading-torch-1-4 text-weldoo-muted">
              Connect LinkedIn and review the profile data returned by the official
              OpenID Connect flow before applying anything to your Weldoo profile.
            </p>
          </div>

          <div className="rounded-weldoo-md border border-weldoo-border-light bg-white shadow-weldoo-sm">
            <div className="border-b border-weldoo-border-light px-torch-20 py-torch-16">
              <h2 className="text-size-body font-bold text-weldoo-ink">
                LinkedIn connection
              </h2>
              <p className="mt-torch-4 text-size-meta text-weldoo-muted">
                Current status: {isConnected ? "Connected" : "Not connected"}
              </p>
            </div>

            <div className="space-y-torch-20 px-torch-20 py-torch-20">
              <FormError>{errorMessage}</FormError>

              <AutoDismissNotice
                message={status === "success" ? "LinkedIn profile data imported." : null}
              />

              {!isConnected ? (
                <div className="rounded-weldoo-md border border-weldoo-border-light bg-weldoo-bg p-torch-16">
                  <p className="text-size-ui font-bold text-weldoo-ink">
                    Connect LinkedIn to import profile data
                  </p>
                  <p className="mt-torch-8 max-w-2xl text-size-meta leading-torch-1-4 text-weldoo-muted">
                    Weldoo will request the standard LinkedIn OIDC scopes: openid,
                    profile, and email. We will show the returned data for review before
                    updating your profile.
                  </p>
                  <Link
                    className="mt-torch-16 inline-flex h-9 items-center justify-center rounded-weldoo-sm bg-weldoo-indigo px-torch-16 text-size-meta font-semibold text-white shadow-weldoo-md transition hover:brightness-105"
                    href="/auth/linkedin/connect"
                  >
                    Connect LinkedIn
                  </Link>
                </div>
              ) : null}

              {isConnected && importedProfile ? (
                <LinkedInImportReview
                  currentProfile={{
                    avatarUrl: currentBaseProfile?.avatar_url ?? profile.avatar_url,
                    bio: currentBaseProfile?.bio ?? null,
                    displayName: currentBaseProfile?.display_name ?? profile.display_name,
                    headline: currentBaseProfile?.headline ?? profile.headline,
                    location: currentBaseProfile?.location ?? profile.location,
                    websiteUrl: currentBaseProfile?.website_url ?? null,
                    yearsExperience: currentProfessionalProfile?.years_experience ?? null,
                  }}
                  importedProfile={importedProfile}
                  isProfessionalProfile={profile.profile_type === "professional"}
                />
              ) : null}

              {isConnected && !importedProfile ? (
                <div className="rounded-weldoo-md border border-weldoo-border-light bg-weldoo-bg p-torch-16">
                  <p className="text-size-ui font-bold text-weldoo-ink">
                    LinkedIn is connected, but no profile data was returned
                  </p>
                  <p className="mt-torch-8 text-size-meta leading-torch-1-4 text-weldoo-muted">
                    You can keep editing your Weldoo profile manually. LinkedIn may not
                    return every field for every account.
                  </p>
                </div>
              ) : null}

              <div className="border-t border-weldoo-border-light pt-torch-16">
                <Link
                  className="text-size-meta font-semibold text-weldoo-indigo hover:underline"
                  href="/settings"
                >
                  Back to settings
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
