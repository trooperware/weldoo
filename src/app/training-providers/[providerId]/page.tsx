import { featureEnabled } from "@/lib/features";
import {z} from "zod";
import {organisationPublicJobs,OrganisationPublicJobs} from "@/components/profile/organisation-public-jobs";
import { OrganisationSectionEditor } from "@/components/profile/organisation-section-editor";
import { organisationSectionsEnabled } from "@/lib/profile/organisation-sections";
import { ProfileActivityContent } from "@/components/profile/profile-activity-content";
import { ProfileOwnerSidebar } from "@/components/profile/profile-owner-sidebar";
import { ProfilePeopleSidebar } from "@/components/profile/profile-people-sidebar";
import { ProfileConnectionSummary } from "@/components/profile/profile-connection-summary";
import { ProfileStatusSelector } from "@/components/profile/profile-status-selector";
import { profileStatusColumns, profileStatusEnabled, savedProfileStatus } from "@/lib/profile/status";
import { ProfileCoverEditor } from "@/components/profile/profile-cover-editor";
import { profileCoverColumns, profileCoverEnabled, savedCoverPosition } from "@/lib/profile/cover";
import { ProfilePhotoEditor } from "@/components/profile/profile-photo-editor";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { OwnProfileTabs, PublicProfileTabs } from "@/components/profile/own-profile-tabs";
import { OwnProfileTabContent } from "@/components/profile/own-profile-tab-content";
import { parseProfileTabSelection, type ProfileTabSearchParams } from "@/lib/profile/tabs";
import { AppShell } from "@/components/app/app-shell";
import { ProfileMessageButton } from "@/components/messages/profile-message-button";
import { ConnectionActionButton } from "@/components/network/connection-action-button";
import {
  PublicProfileAboutCard,
  PublicProfileHeaderCard,
} from "@/components/profile/public-profile-layout";
import { OrganisationBusinessTypes } from "@/components/profile/organisation-profile-badges";
import { organisationDetailsColumns, organisationDetailsEnabled } from "@/lib/profile/organisation";
import { getAppShellAuth } from "@/lib/auth/session";
import { getConnectionActionState } from "@/lib/network/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

type TrainingProviderRow = Tables<"training_providers">;

type TrainingProviderPublicPageProps = {
  searchParams: Promise<ProfileTabSearchParams>;
  params: Promise<{
    providerId: string;
  }>;
};

export async function generateMetadata({
  params,
}: TrainingProviderPublicPageProps): Promise<Metadata> {
  const { providerId } = await params;
  if(!z.string().uuid().safeParse(providerId).success)notFound();
  const supabase = await createSupabaseServerClient();
  const { data: providerData } = await supabase
    .from("training_providers")
    .select("name, description, training_types")
    .eq("id", providerId)
    .maybeSingle();

  if (!providerData) {
    return {
      title: "Training provider profile | Weldoo",
    };
  }

  const provider = providerData as Pick<
    TrainingProviderRow,
    "description" | "name" | "training_types"
  >;

  return {
    description:
      provider.description ??
      provider.training_types.join(", ") ??
      "Weldoo training provider profile.",
    title: `${provider.name} | Weldoo`,
  };
}

export default async function TrainingProviderPublicPage({
  params,
  searchParams,
}: TrainingProviderPublicPageProps) {
  const { providerId } = await params;
  if(!z.string().uuid().safeParse(providerId).success)notFound();
  const query = await searchParams;
  const requestedSelection = parseProfileTabSelection(query);
  const supabase = await createSupabaseServerClient();
  const { data: providerData, error: entityReadError } = await supabase
    .from("training_providers")
    .select(
      profileCoverColumns(profileStatusColumns(organisationDetailsColumns("id, owner_profile_id, name, location, description, website_url, contact_email, training_types, logo_url, cover_url" + (organisationSectionsEnabled() ? ", sector" : "")))),
    )
    .eq("id", providerId)
    .maybeSingle();

  if (entityReadError) throw new Error("Could not load this organisation profile. Please retry.");

  if (!providerData) {
    notFound();
  }

  const provider = providerData as TrainingProviderRow;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = user?.id === provider.owner_profile_id;
  const publicJobs = await organisationPublicJobs(supabase,provider.id,true,requestedSelection.pages.createdJobs??1);
  const selection = isOwner || requestedSelection.tab === "activity" || (requestedSelection.tab === "jobs" && publicJobs.count>0) ? requestedSelection : {tab:"about" as const,pages:{}};
  const [appShellAuth, connectionAction] = await Promise.all([
    getAppShellAuth(),
    getConnectionActionState(supabase, user?.id, provider.owner_profile_id),
  ]);
  const canMessageProfile =
    Boolean(user && !isOwner) && connectionAction.connectionStatus === "accepted";
  const editorValues = {name:provider.name, sector:(organisationSectionsEnabled() ? provider.sector : undefined) ?? "", location:provider.location ?? "", website:provider.website_url ?? "", description:provider.description ?? "", businessTypes: (organisationDetailsEnabled() || organisationSectionsEnabled()) ? provider.business_types ?? [] : []};
  const providerDetails = [
    provider.website_url ? {label:"Website",value:<a href={/^https?:\/\//i.test(provider.website_url) ? provider.website_url : undefined} className="text-weldoo-indigo" target="_blank" rel="noreferrer">{provider.website_url}</a>} : null,
    editorValues.sector ? {label:"Sector",value:editorValues.sector} : null,
    editorValues.businessTypes.length ? {label:"Type of business",value:<OrganisationBusinessTypes businessTypes={editorValues.businessTypes} />} : null,
  ].filter(Boolean) as {label:string;value:ReactNode}[];

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto max-w-[1128px] px-0 pb-20 pt-[28px] torch-under-desktop:max-w-[600px] torch-mobile:px-0 torch-mobile:pt-0">
        <div className="grid grid-cols-1 gap-torch-24 torch-desktop:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-w-0 flex-col gap-torch-16 torch-mobile:gap-torch-8">
          <PublicProfileHeaderCard
            connectionSummary={<ProfileConnectionSummary supabase={supabase} viewerId={user?.id} targetId={provider.owner_profile_id} name={provider.name} />}
            coverPosition={savedCoverPosition(provider)}
            coverAction={isOwner ? <ProfileCoverEditor enabled={profileCoverEnabled()} currentUrl={provider.cover_url} currentPosition={savedCoverPosition(provider)} /> : undefined}
            photoAction={isOwner ? <ProfilePhotoEditor enabled={featureEnabled("PROFILE_PHOTO_V23")} currentUrl={provider.logo_url} initial={provider.name.slice(0, 1).toUpperCase()} square /> : undefined}
            actions={
              <>
                {isOwner ? (
                  <>
                    {organisationSectionsEnabled() ? <OrganisationSectionEditor values={editorValues} legacyOpen={query.edit === "legacy"} /> : (
                    <Link
                      aria-label="Edit profile"
                      title="Edit"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-weldoo-border-light bg-white text-weldoo-muted hover:text-weldoo-indigo"
                      href="/training-provider/edit"
                    >
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg>
                    </Link>
                    )}

                  </>
                ) : null}
                <ConnectionActionButton
                  item={connectionAction}
                  recipientAvatarUrl={provider.logo_url}
                  recipientInitials={provider.name.slice(0, 1).toUpperCase()}
                  recipientName={provider.name}
                  recipientRole={
                    provider.training_types.length
                      ? provider.training_types.join(", ")
                      : "School"
                  }
                  size="profile"
                />
                <ProfileMessageButton
                  showUnavailable={!isOwner}
                  canMessage={canMessageProfile}
                  recipientName={provider.name}
                  recipientProfileId={provider.owner_profile_id}
                />
              </>
            }
            avatarShape="square"
            avatarUrl={provider.logo_url}
            badges={<><ProfileStatusSelector enabled={profileStatusEnabled()} isOwner={isOwner} currentStatus={savedProfileStatus((profileStatusEnabled() || organisationDetailsEnabled() || organisationSectionsEnabled()) ? provider.current_status : undefined)} /><OrganisationBusinessTypes businessTypes={editorValues.businessTypes} /></>}
            coverUrl={provider.cover_url}
            headline={editorValues.sector || provider.training_types[0] || null}
            initials={provider.name.slice(0, 1).toUpperCase()}
            metaItems={[
              ...(provider.location
                ? [{ label: provider.location, type: "location" as const }]
                : []),
              { label: "School", type: "role" as const },
              ...(provider.website_url ? [{ label: "Website", type: "link" as const, href: provider.website_url }] : []),
            ]}
            name={provider.name}
            tone="training"
            tabs={isOwner ? <OwnProfileTabs baseHref={`/training-providers/${provider.id}`} selection={selection} /> : <PublicProfileTabs showJobs={publicJobs.count>0} baseHref={`/training-providers/${provider.id}`} selection={selection} />}
            typeLabel="School"
          />



          <div className="flex min-w-0 flex-col gap-torch-16" id="profile-tab-content">
            {!isOwner&&selection.tab === "jobs" ? <OrganisationPublicJobs db={supabase} listing={publicJobs} baseHref={`/training-providers/${provider.id}?tab=jobs`} selectedId={typeof query.job==="string"?query.job:undefined} auth={appShellAuth}/> : selection.tab === "activity" ? <ProfileActivityContent supabase={supabase} targetId={provider.owner_profile_id} baseHref={`/training-providers/${provider.id}`} selection={selection} isOwner={isOwner} actor={{name:provider.name,avatarUrl:provider.logo_url,href:`/training-providers/${provider.id}`}} viewer={appShellAuth?{name:appShellAuth.displayName,avatarUrl:appShellAuth.avatarUrl,href:appShellAuth.publicProfileHref??"/",headline:appShellAuth.headline}:undefined} /> : !isOwner || selection.tab === "about" ? <>
              <PublicProfileAboutCard description={provider.description} organisation editAction={isOwner && organisationSectionsEnabled() ? <OrganisationSectionEditor values={editorValues} section="about" legacyOpen={query.edit === "legacy"} /> : undefined} editHref={isOwner && !organisationSectionsEnabled() ? "/training-provider/edit#description" : undefined}>
                {providerDetails.length ? (
                  <div className="grid grid-cols-2 gap-torch-16 text-size-ui">
                    {providerDetails.map((detail) => (
                      <div key={detail.label}>
                        <p className="mb-torch-4 text-size-badge font-bold uppercase tracking-[.04em] text-weldoo-muted">{detail.label}</p>
                        <div className="text-weldoo-ink [overflow-wrap:anywhere]">{detail.value}</div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </PublicProfileAboutCard>

            </> : <OwnProfileTabContent
              supabase={supabase} ownerId={provider.owner_profile_id} profileType="training_provider"
              baseHref={`/training-providers/${provider.id}`} selection={selection}
            />}
          </div>

        </div>
        {isOwner ? <ProfileOwnerSidebar supabase={supabase} profileId={provider.owner_profile_id} completeness={{photo:Boolean(provider.logo_url),experience:Boolean(provider.description?.trim()),certifications:false,availability:(profileStatusEnabled() || organisationDetailsEnabled() || organisationSectionsEnabled()) && provider.current_status==="hiring"}} /> : <ProfilePeopleSidebar supabase={supabase} viewerId={user?.id} targetId={provider.owner_profile_id} />}
        </div>
      </main>
    </AppShell>
  );
}
