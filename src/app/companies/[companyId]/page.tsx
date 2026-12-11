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

type CompanyRow = Tables<"companies">;

type CompanyPublicPageProps = {
  searchParams: Promise<ProfileTabSearchParams>;
  params: Promise<{
    companyId: string;
  }>;
};

export async function generateMetadata({
  params,
}: CompanyPublicPageProps): Promise<Metadata> {
  const { companyId } = await params;
  if(!z.string().uuid().safeParse(companyId).success)notFound();
  const supabase = await createSupabaseServerClient();
  const { data: companyData } = await supabase
    .from("companies")
    .select("name, sector, description")
    .eq("id", companyId)
    .maybeSingle();

  if (!companyData) {
    return {
      title: "Company profile | Weldoo",
    };
  }

  const company = companyData as Pick<CompanyRow, "description" | "name" | "sector">;

  return {
    description: company.description ?? company.sector ?? "Weldoo company profile.",
    title: `${company.name} | Weldoo`,
  };
}

export default async function CompanyPublicPage({ params, searchParams }: CompanyPublicPageProps) {
  const { companyId } = await params;
  if(!z.string().uuid().safeParse(companyId).success)notFound();
  const query = await searchParams;
  const requestedSelection = parseProfileTabSelection(query);
  const supabase = await createSupabaseServerClient();
  const { data: companyData, error: entityReadError } = await supabase
    .from("companies")
    .select(
      profileCoverColumns(profileStatusColumns(organisationDetailsColumns("id, owner_profile_id, name, sector, company_size, location, description, website_url, contact_email, logo_url, cover_url"))),
    )
    .eq("id", companyId)
    .maybeSingle();

  if (entityReadError) throw new Error("Could not load this organisation profile. Please retry.");

  if (!companyData) {
    notFound();
  }

  const company = companyData as CompanyRow;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = user?.id === company.owner_profile_id;
  const publicJobs = await organisationPublicJobs(supabase,company.id,false,requestedSelection.pages.createdJobs??1);
  const selection = isOwner || requestedSelection.tab === "activity" || (requestedSelection.tab === "jobs" && publicJobs.count>0) ? requestedSelection : {tab:"about" as const,pages:{}};
  const [appShellAuth, connectionAction] = await Promise.all([
    getAppShellAuth(),
    getConnectionActionState(supabase, user?.id, company.owner_profile_id),
  ]);
  const canMessageProfile =
    Boolean(user && !isOwner) && connectionAction.connectionStatus === "accepted";
  const editorValues = {name:company.name, sector:(company.sector) ?? "", location:company.location ?? "", website:company.website_url ?? "", description:company.description ?? "", businessTypes: (organisationDetailsEnabled() || organisationSectionsEnabled()) ? company.business_types ?? [] : []};
  const companyDetails = [
    company.website_url ? {label:"Website",value:<a href={/^https?:\/\//i.test(company.website_url) ? company.website_url : undefined} className="text-weldoo-indigo" target="_blank" rel="noreferrer">{company.website_url}</a>} : null,
    editorValues.sector ? {label:"Sector",value:editorValues.sector} : null,
    company.company_size ? {label:"Company size",value:`${company.company_size} employees`} : null,
    editorValues.businessTypes.length ? {label:"Type of business",value:<OrganisationBusinessTypes businessTypes={editorValues.businessTypes} />} : null,
  ].filter(Boolean) as {label:string;value:ReactNode}[];

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto max-w-[1128px] px-0 pb-20 pt-[28px] torch-under-desktop:max-w-[600px] torch-mobile:px-0 torch-mobile:pt-0">
        <div className="grid grid-cols-1 gap-torch-24 torch-desktop:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-w-0 flex-col gap-torch-16 torch-mobile:gap-torch-8">
          <PublicProfileHeaderCard
            connectionSummary={<ProfileConnectionSummary supabase={supabase} viewerId={user?.id} targetId={company.owner_profile_id} name={company.name} />}
            coverPosition={savedCoverPosition(company)}
            coverAction={isOwner ? <ProfileCoverEditor enabled={profileCoverEnabled()} currentUrl={company.cover_url} currentPosition={savedCoverPosition(company)} /> : undefined}
            photoAction={isOwner ? <ProfilePhotoEditor enabled={featureEnabled("PROFILE_PHOTO_V23")} currentUrl={company.logo_url} initial={company.name.slice(0, 1).toUpperCase()} square /> : undefined}
            actions={
              <>
                {isOwner ? (
                  <>
                    {organisationSectionsEnabled() ? <OrganisationSectionEditor values={editorValues} legacyOpen={query.edit === "legacy"} /> : (
                    <Link
                      aria-label="Edit profile"
                      title="Edit"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-weldoo-border-light bg-white text-weldoo-muted hover:text-weldoo-indigo"
                      href="/company/edit"
                    >
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg>
                    </Link>
                    )}

                  </>
                ) : null}
                <ConnectionActionButton
                  item={connectionAction}
                  recipientAvatarUrl={company.logo_url}
                  recipientInitials={company.name.slice(0, 1).toUpperCase()}
                  recipientName={company.name}
                  recipientRole={company.sector ?? "Weldoo member"}
                  size="profile"
                />
                <ProfileMessageButton
                  showUnavailable={!isOwner}
                  canMessage={canMessageProfile}
                  recipientName={company.name}
                  recipientProfileId={company.owner_profile_id}
                />
              </>
            }
            avatarShape="square"
            avatarUrl={company.logo_url}
            badges={<><ProfileStatusSelector enabled={profileStatusEnabled()} isOwner={isOwner} currentStatus={savedProfileStatus((profileStatusEnabled() || organisationDetailsEnabled() || organisationSectionsEnabled()) ? company.current_status : undefined)} /><OrganisationBusinessTypes businessTypes={editorValues.businessTypes} /></>}
            coverUrl={company.cover_url}
            headline={company.sector}
            initials={company.name.slice(0, 1).toUpperCase()}
            metaItems={[
              ...(company.location ? [{ label: company.location, type: "location" as const }] : []),
              ...(company.company_size ? [{ label: company.company_size, type: "role" as const }] : []),
              ...(company.website_url ? [{ label: "Website", type: "link" as const, href: company.website_url }] : []),
            ]}
            name={company.name}
            tone="company"
            tabs={isOwner ? <OwnProfileTabs baseHref={`/companies/${company.id}`} selection={selection} /> : <PublicProfileTabs showJobs={publicJobs.count>0} baseHref={`/companies/${company.id}`} selection={selection} />}
            typeLabel="Company"
          />



          <div className="flex min-w-0 flex-col gap-torch-16" id="profile-tab-content">
            {!isOwner&&selection.tab === "jobs" ? <OrganisationPublicJobs db={supabase} listing={publicJobs} baseHref={`/companies/${company.id}?tab=jobs`} selectedId={typeof query.job==="string"?query.job:undefined} auth={appShellAuth}/> : selection.tab === "activity" ? <ProfileActivityContent supabase={supabase} targetId={company.owner_profile_id} baseHref={`/companies/${company.id}`} selection={selection} isOwner={isOwner} actor={{name:company.name,avatarUrl:company.logo_url,href:`/companies/${company.id}`}} viewer={appShellAuth?{name:appShellAuth.displayName,avatarUrl:appShellAuth.avatarUrl,href:appShellAuth.publicProfileHref??"/",headline:appShellAuth.headline}:undefined} /> : !isOwner || selection.tab === "about" ? <>
              <PublicProfileAboutCard description={company.description} organisation editAction={isOwner && organisationSectionsEnabled() ? <OrganisationSectionEditor values={editorValues} section="about" legacyOpen={query.edit === "legacy"} /> : undefined} editHref={isOwner && !organisationSectionsEnabled() ? "/company/edit#description" : undefined}>
                {companyDetails.length ? (
                  <div className="grid grid-cols-2 gap-torch-16 text-size-ui">
                    {companyDetails.map((detail) => (
                      <div key={detail.label}>
                        <p className="mb-torch-4 text-size-badge font-bold uppercase tracking-[.04em] text-weldoo-muted">{detail.label}</p>
                        <div className="text-weldoo-ink [overflow-wrap:anywhere]">{detail.value}</div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </PublicProfileAboutCard>

            </> : <OwnProfileTabContent
              supabase={supabase} ownerId={company.owner_profile_id} profileType="company"
              baseHref={`/companies/${company.id}`} selection={selection}
            />}
          </div>

        </div>
        {isOwner ? <ProfileOwnerSidebar supabase={supabase} profileId={company.owner_profile_id} completeness={{photo:Boolean(company.logo_url),experience:Boolean(company.description?.trim()),certifications:false,availability:(profileStatusEnabled() || organisationDetailsEnabled() || organisationSectionsEnabled()) && company.current_status==="hiring"}} /> : <ProfilePeopleSidebar supabase={supabase} viewerId={user?.id} targetId={company.owner_profile_id} />}
        </div>
      </main>
    </AppShell>
  );
}
