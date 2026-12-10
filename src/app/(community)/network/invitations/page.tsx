import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { NetworkInvitationsFeed } from "@/components/network/network-invitations-feed";
import { NetworkInvitationsError } from "@/components/network/network-invitations-error";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { getAppShellIdentity } from "@/lib/auth/session";
import { getNetworkInvitations, NETWORK_INVITATIONS_PAGE_SIZE } from "@/lib/network/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  description: "Manage your Weldoo network invitations.",
  title: "Invitations | Weldoo",
};

type NetworkInvitationsPageProps = {
  searchParams: Promise<{
    tab?: string | string[];
    page?: string | string[];
  }>;
};

function TabLink({
  active,
  children,
  href,
}: {
  active: boolean;
  children: React.ReactNode;
  href: string;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={[
        "-mb-torch-2 border-b-[2.5px] px-torch-20 py-torch-10 text-sm font-semibold transition",
        active
          ? "border-weldoo-indigo text-weldoo-indigo"
          : "border-transparent text-weldoo-muted hover:text-weldoo-ink",
      ].join(" ")}
      href={href}
    >
      {children}
    </Link>
  );
}

export default async function NetworkInvitationsPage({
  searchParams,
}: NetworkInvitationsPageProps) {
  const [params, appShellAuth] = await Promise.all([
    searchParams,
    getAppShellIdentity(),
  ]);

  if (!appShellAuth?.profileId) {
    redirect("/auth/sign-in");
  }

  const activeTab = params.tab === "sent" ? "sent" : "received";
  const page = typeof params.page === "string" && /^\d{1,6}$/.test(params.page) ? Math.max(1, Math.min(100000, Number(params.page))) : 1;
  const supabase = await createSupabaseServerClient();
  const result = await getNetworkInvitations(supabase, appShellAuth.profileId, { page }).then((data) => ({ data, error: false })).catch(() => ({ data: null, error: true }));
  const invitations = result.data;
  const visibleInvitations =
    (activeTab === "sent" ? invitations?.sent : invitations?.received) ?? [];
  const total = (activeTab === "sent" ? invitations?.sentCount : invitations?.receivedCount) ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / NETWORK_INVITATIONS_PAGE_SIZE));
  const pageHref = (next: number) => `/network/invitations?tab=${activeTab}&page=${next}`;

  return (
    <>
      <main>
        <section className="mx-auto grid max-w-[600px] torch-desktop:max-w-[1128px] grid-cols-1 items-start gap-torch-24 px-torch-16 pb-20 pt-torch-24 torch-desktop:grid-cols-[225px_minmax(0,1fr)]">
          <NetworkSidebar
            avatarUrl={appShellAuth.avatarUrl}
            displayName={appShellAuth.displayName}
            email={appShellAuth.email}
            headline={appShellAuth.headline}
            isAuthenticated
            location={appShellAuth.location}
            onboardingCompleted={appShellAuth.onboardingCompleted}
            profileType={appShellAuth.profileType}
            publicProfileHref={appShellAuth.publicProfileHref}
          />

          <div className="min-w-0 max-w-[680px]">
            <div className="mb-torch-20 flex flex-wrap items-center justify-between gap-torch-12">
              <h1 className="text-size-section-title font-extrabold tracking-[-0.3px] text-weldoo-ink">
              Manage invitations
              </h1>
            </div>

            <section className="mb-torch-16 rounded-xl border border-weldoo-border-light bg-white px-torch-16 py-torch-20 shadow-weldoo-sm torch-wide:px-torch-24">
              <div className="mb-torch-20 flex border-b-2 border-weldoo-border-light">
                <TabLink active={activeTab === "received"} href="/network/invitations">
                  Received{" "}
                  <span className="text-xs font-medium text-weldoo-muted">
                    {invitations ? `(${invitations.receivedCount})` : ""}
                  </span>
                </TabLink>
                <TabLink active={activeTab === "sent"} href="/network/invitations?tab=sent">
                  Sent{" "}
                  <span className="text-xs font-medium text-weldoo-muted">
                    {invitations ? `(${invitations.sentCount})` : ""}
                  </span>
                </TabLink>
              </div>

              {result.error ? <NetworkInvitationsError /> : page > 1 && !visibleInvitations.length ? <div className="py-torch-32 text-center text-sm text-weldoo-muted"><p>No invitations on this page.</p><Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={pageHref(1)}>First page</Link></div> : <NetworkInvitationsFeed totalCount={total} invitations={visibleInvitations} mode={activeTab} page={page} totalPages={totalPages}/>}

            </section>
          </div>
        </section>
      </main>
    </>
  );
}
