import { readWithVerifiedUser } from "@/lib/auth/verified-read";
import { organisationDetailsEnabled } from "@/lib/profile/organisation";
import type { Metadata } from "next";

import { NetworkDirectory } from "@/components/network/network-directory";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { getAppShellIdentity, getCurrentUser } from "@/lib/auth/session";
import { parseNetworkFilters, unavailableNetworkFilters } from "@/lib/network/filters";
import { professionalSkillsEnabled } from "@/lib/profile/skills";
import {
  getNetworkDirectoryPage,
  getNetworkInvitations,
} from "@/lib/network/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  description: "Discover welders, companies, and training providers on Weldoo.",
  title: "Network | Weldoo",
};

type NetworkPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parsePage(value?: string | string[]) {
  if (typeof value !== "string") return 1;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
}

export default async function NetworkPage({ searchParams }: NetworkPageProps) {
  const [appShellAuth, result] = await Promise.all([getAppShellIdentity(), (async () => {
  const params = await searchParams;
  const page = parsePage(params.page);
  const { filters, invalid } = parseNetworkFilters(params);
  const structuredSkillsEnabled = professionalSkillsEnabled();
  const filterIssue: "invalid" | "unavailable" | undefined = invalid ? "invalid" : unavailableNetworkFilters(filters, structuredSkillsEnabled, organisationDetailsEnabled()) ? "unavailable" : undefined;
  const supabase = await createSupabaseServerClient();
  const load = (profileId?: string) => Promise.allSettled([
    filterIssue ? Promise.resolve(null) : getNetworkDirectoryPage(supabase, page, filters, profileId),
    getNetworkInvitations(supabase, profileId, { summary: true }),
  ]);
  const verified = await readWithVerifiedUser(supabase, load, getCurrentUser);
  const [directoryResult, invitationsResult] = verified?.data ?? await load();
  return {page, filters, structuredSkillsEnabled, filterIssue, directoryResult, invitationsResult};
  })()]);
  const {page, filters, structuredSkillsEnabled, filterIssue, directoryResult, invitationsResult} = result;
  const directory = directoryResult.status === "fulfilled" ? directoryResult.value : null;
  const invitations = invitationsResult.status === "fulfilled" ? invitationsResult.value.received : [];

  return (
    <>
      <main className="px-0">
        <section className="torch-page-grid">
          <NetworkSidebar
            avatarUrl={appShellAuth?.avatarUrl}
            displayName={appShellAuth?.displayName}
            email={appShellAuth?.email}
            headline={appShellAuth?.headline}
            isAuthenticated={Boolean(appShellAuth)}
            location={appShellAuth?.location}
            onboardingCompleted={appShellAuth?.onboardingCompleted}
            profileType={appShellAuth?.profileType}
            publicProfileHref={appShellAuth?.publicProfileHref}
          />

          <NetworkDirectory
            filters={filters}
            filterIssue={filterIssue}
            invitations={invitations}
            invitationsCount={invitationsResult.status === "fulfilled" ? invitationsResult.value.receivedCount : 0}
            invitationsLoadError={invitationsResult.status === "rejected"}
            items={directory?.items ?? []}
            loadError={directoryResult.status === "rejected"}
            page={directory?.page ?? page}
            businessTypesEnabled={organisationDetailsEnabled()}
            structuredSkillsEnabled={structuredSkillsEnabled}
            totalCount={directory?.totalCount ?? 0}
            totalPages={directory?.totalPages ?? 1}
          />
        </section>
      </main>
    </>
  );
}
