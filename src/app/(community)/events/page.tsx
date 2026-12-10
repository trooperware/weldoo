import {requestZone} from '@/lib/time/request-zone';
import type { Metadata } from "next";
import { Suspense } from "react";

import { EventsLoading } from "@/components/events/events-loading";
import { EventsDiscoveryResults } from "@/components/events/events-discovery-results";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { getAppShellIdentity } from "@/lib/auth/session";
import { eventsDiscoveryEnabled, parseEventSelection } from "@/lib/events/filters";

export const metadata: Metadata = {
  description: "Discover welding industry events, forums, and sector meetings on Weldoo.",
  title: "Events | Weldoo",
};

type EventsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const [params, auth] = await Promise.all([searchParams, getAppShellIdentity()]);
  const selection = parseEventSelection(params,new Date(),await requestZone());

  return (
    <>
      <main className="px-0">
        <section className="torch-page-grid">
          <div className="hidden min-w-0 torch-desktop:sticky torch-desktop:top-[calc(var(--layout-shell-header-height)+16px)] torch-desktop:block [&>aside]:flex">
            <NetworkSidebar
              avatarUrl={auth?.avatarUrl}
              displayName={auth?.displayName}
              email={auth?.email}
              headline={auth?.headline}
              isAuthenticated={Boolean(auth)}
              location={auth?.location}
              onboardingCompleted={auth?.onboardingCompleted}
              profileType={auth?.profileType}
              publicProfileHref={auth?.publicProfileHref}
            />
          </div>
          <Suspense fallback={<EventsLoading />}>
            <EventsDiscoveryResults canManage={Boolean(auth?.status === "active" && auth.onboardingCompleted && ((auth.profileType === "company" && auth.publicProfileHref?.startsWith("/companies/")) || (auth.profileType === "training_provider" && auth.publicProfileHref?.startsWith("/training-providers/"))))} enabled={eventsDiscoveryEnabled()} selection={selection} />
          </Suspense>
        </section>
      </main>
    </>
  );
}
