import { featureEnabled } from "@/lib/features";
import {PROFILE_LANGUAGES} from "@/lib/profile/identity";
import {z} from "zod";
import {ProfileCompletedCourses} from "@/components/profile/profile-completed-courses";
import {ProfileSkillsSections} from "@/components/profile/profile-skills-sections";
import {ProfileHeaderEditor} from "@/components/profile/profile-header-editor";
import {profileSectionsEnabled} from "@/lib/profile/sections";
import { ProfileActivityContent } from "@/components/profile/profile-activity-content";
import { professionalCompleteness } from "@/lib/profile/completeness";
import { ProfileOwnerSidebar } from "@/components/profile/profile-owner-sidebar";
import { ProfilePeopleSidebar } from "@/components/profile/profile-people-sidebar";
import { ProfileConnectionSummary } from "@/components/profile/profile-connection-summary";
import { ProfileEducationSection } from "@/components/profile/profile-education-section";
import { educationSchema, profileEducationEnabled } from "@/lib/profile/education";
import { ProfileExperienceSection } from "@/components/profile/profile-experience-section";
import { experienceSchema, profileExperienceEnabled } from "@/lib/profile/experience";
import { ProfileStatusSelector } from "@/components/profile/profile-status-selector";
import { profileStatusEnabled, savedProfileStatus } from "@/lib/profile/status";
import { ProfileCoverEditor } from "@/components/profile/profile-cover-editor";
import { profileCoverColumns, profileCoverEnabled, savedCoverPosition } from "@/lib/profile/cover";
import { ProfilePhotoEditor } from "@/components/profile/profile-photo-editor";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { jobApplicantsEnabled } from "@/lib/jobs/applicant-reviews";

import { OwnProfileTabs, PublicProfileTabs } from "@/components/profile/own-profile-tabs";
import { OwnProfileTabContent } from "@/components/profile/own-profile-tab-content";
import { parseProfileTabSelection, type ProfileTabSearchParams } from "@/lib/profile/tabs";
import { AppShell } from "@/components/app/app-shell";
import { ProfileMessageButton } from "@/components/messages/profile-message-button";
import { ConnectionActionButton } from "@/components/network/connection-action-button";
import { ProfessionalSkillsCard } from "@/components/profile/professional-skills-card";
import { PROFESSIONAL_ROLES } from "@/lib/constants/profile-skills";
import { mergeSavedSkills, professionalDetailsColumns, professionalSkillsEnabled } from "@/lib/profile/skills";
import {
  PublicProfileAboutCard,
  PublicProfileHeaderCard,
  PublicProfileSectionCard,
} from "@/components/profile/public-profile-layout";
import { getAppShellAuth } from "@/lib/auth/session";
import { getConnectionActionState } from "@/lib/network/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

type ProfileRow = Tables<"profiles">;
type ProfessionalProfileRow = Tables<"professional_profiles">;

type ProfessionalPublicPageProps = {
  searchParams: Promise<ProfileTabSearchParams>;
  params: Promise<{
    profileId: string;
  }>;
};

export async function generateMetadata({
  params,
}: ProfessionalPublicPageProps): Promise<Metadata> {
  const { profileId } = await params;
  if(!z.string().uuid().safeParse(profileId).success)notFound();
  const supabase = await createSupabaseServerClient();
  const { data: profileData, error: baseReadError } = await supabase
    .from("profiles")
    .select("display_name, headline, bio")
    .eq("id", profileId)
    .eq("profile_type", "professional")
    .maybeSingle();

  if (baseReadError) throw new Error("Could not load this profile. Please retry.");

  if (!profileData) {
    return {
      title: "Professional profile | Weldoo",
    };
  }

  const profile = profileData as Pick<ProfileRow, "bio" | "display_name" | "headline">;

  return {
    description: profile.bio ?? profile.headline ?? "Weldoo professional profile.",
    title: `${profile.display_name} | Weldoo`,
  };
}

export default async function ProfessionalPublicPage({
  params,
  searchParams,
}: ProfessionalPublicPageProps) {
  const { profileId } = await params;
  if(!z.string().uuid().safeParse(profileId).success)notFound();
  const query = await searchParams;
  const preview = jobApplicantsEnabled() && query.applicantPreview === "1";
  const ProfileFrame = preview ? Fragment : AppShell;
  const requestedSelection = parseProfileTabSelection(query);
  const supabase = await createSupabaseServerClient();
  const { data: profileData, error: baseReadError } = await supabase
    .from("profiles")
    .select(
      profileCoverColumns("id, display_name, headline, bio, location, website_url, avatar_url, cover_url, profile_type"),
    )
    .eq("id", profileId)
    .eq("profile_type", "professional")
    .maybeSingle();

  if (baseReadError) throw new Error("Could not load this profile. Please retry.");

  if (!profileData) {
    notFound();
  }

  const { data: professionalData, error: professionalReadError } = await supabase
    .from("professional_profiles")
    .select(
      professionalDetailsColumns(),
    )
    .eq("profile_id", profileId)
    .maybeSingle();

  if (professionalReadError) throw new Error("Could not load this professional profile. Please retry.");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const profile = profileData as ProfileRow;
  const professional = professionalData as ProfessionalProfileRow | null;
  const isOwner = user?.id === profile.id;
  const identityResult = isOwner && profileSectionsEnabled()
    ? await supabase.from("professional_identity").select("*").eq("profile_id",profile.id).maybeSingle() : null;
  if(identityResult?.error) throw new Error("Could not load your profile details. Please retry.");
  const savedIdentity=identityResult?.data as Tables<"professional_identity">|null;
  const [first,...rest]=profile.display_name.trim().split(/\s+/);
  const savedName=savedIdentity && [savedIdentity.first_name,savedIdentity.last_name].filter(Boolean).join(" ")===profile.display_name;
  const identity={
    firstName:savedName?savedIdentity.first_name:first,lastName:savedName?savedIdentity.last_name:rest.join(" "),
    headline:profile.headline??"",company:(professional as (ProfessionalProfileRow & {company_name?:string})|null)?.company_name??"",
    organisationId:savedIdentity?.company_id??savedIdentity?.school_id??null,location:profile.location??"",years:professional?.years_experience??null,
    languages:PROFILE_LANGUAGES.filter(language=>savedIdentity?.languages.includes(language)),email:savedIdentity?.contact_email??"",
    phone:savedIdentity?.phone??"",postalCode:savedIdentity?.postal_code??"",country:savedIdentity?.country??"",birthday:savedIdentity?.birthday??"",
  };
  const selection = isOwner || requestedSelection.tab === "activity" ? requestedSelection : {tab:"about" as const,pages:{}};
  const [appShellAuth, connectionAction] = await Promise.all([
    getAppShellAuth(),
    getConnectionActionState(supabase, user?.id, profile.id),
  ]);
  const canMessageProfile =
    Boolean(user && !isOwner) && connectionAction.connectionStatus === "accepted";
  const professionalBadges = <ProfileStatusSelector enabled={profileStatusEnabled()} isOwner={isOwner} professional currentStatus={savedProfileStatus(profileStatusEnabled() ? professional?.current_status : undefined, professional?.availability)} />;
  const professionalDetails = [
    profile.website_url
      ? {
          label: "Website",
          value: (
            <a
              className="break-words text-torch-indigo hover:underline"
              href={profile.website_url}
              rel="noreferrer"
              target="_blank"
            >
              {profile.website_url}
            </a>
          ),
        }
      : null,
    !professionalSkillsEnabled() && professional?.welding_processes?.length
      ? {
          label: "Welding processes",
          value: professional.welding_processes.join(", "),
        }
      : null,
    !professionalSkillsEnabled() && professional?.materials?.length
      ? { label: "Materials", value: professional.materials.join(", ") }
      : null,
    !professionalSkillsEnabled() && professional?.positions?.length
      ? { label: "Saved positions", value: professional.positions.join(", ") }
      : null,
    professional?.certifications?.length
      ? {
          label: "Self-declared certifications",
          value: professional.certifications.join(", "),
        }
      : null,
    professional?.work_preferences?.length
      ? {
          label: "Work preferences",
          value: professional.work_preferences.join(", "),
        }
      : null,
  ].filter(Boolean) as { label: string; value: ReactNode }[];

  return (
    <ProfileFrame {...(preview ? {} : {auth:appShellAuth})}>
      <main className="mx-auto max-w-[1128px] px-0 pb-20 pt-[28px] torch-under-desktop:max-w-[600px] torch-mobile:px-0 torch-mobile:pt-0">
        <div className="grid grid-cols-1 gap-torch-24 torch-desktop:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-w-0 flex-col gap-torch-16 torch-mobile:gap-torch-8">
          <PublicProfileHeaderCard
            connectionSummary={<ProfileConnectionSummary supabase={supabase} viewerId={user?.id} targetId={profile.id} name={profile.display_name} />}
            coverPosition={savedCoverPosition(profile)}
            coverAction={isOwner ? <ProfileCoverEditor enabled={profileCoverEnabled()} currentUrl={profile.cover_url} currentPosition={savedCoverPosition(profile)} /> : undefined}
            photoAction={isOwner ? <ProfilePhotoEditor enabled={featureEnabled("PROFILE_PHOTO_V23")} currentUrl={profile.avatar_url} initial={profile.display_name.slice(0, 1).toUpperCase()} /> : undefined}
            actions={
              <>
                {isOwner ? (
                  <>
                    {profileSectionsEnabled() ? <ProfileHeaderEditor initialOpen={query.edit === "profile"} values={identity} bio={profile.bio??""}/> : (<Link
                      aria-label="Edit profile"
                      title="Edit"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-weldoo-border-light bg-white text-weldoo-muted hover:text-weldoo-indigo"
                      href="/profile/edit"
                    >
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg>
                    </Link>)}

                  </>
                ) : null}
                <ConnectionActionButton
                  item={connectionAction}
                  recipientAvatarUrl={profile.avatar_url}
                  recipientInitials={profile.display_name.slice(0, 1).toUpperCase()}
                  recipientName={profile.display_name}
                  recipientRole={profile.headline ?? "Weldoo member"}
                  size="profile"
                />
                <ProfileMessageButton
                  showUnavailable={!isOwner}
                  canMessage={canMessageProfile}
                  recipientName={profile.display_name}
                  recipientProfileId={profile.id}
                />
              </>
            }
            avatarShape="round"
            avatarUrl={profile.avatar_url}
            badges={professionalBadges}
            coverUrl={profile.cover_url}
            headline={profile.headline}
            initials={profile.display_name.slice(0, 1).toUpperCase()}
            metaItems={[
              ...(profileSectionsEnabled() && (professional as ProfessionalProfileRow & {company_name?:string})?.company_name ? [{label:(professional as ProfessionalProfileRow & {company_name:string}).company_name,type:"role" as const}] : []),
              ...(profile.location
                ? [{ label: profile.location, type: "location" as const }]
                : []),
              ...(!profileSectionsEnabled() && professional?.professional_roles?.[0] && PROFESSIONAL_ROLES.some((role) => role.value === professional.professional_roles[0])
                ? [{ label: PROFESSIONAL_ROLES.find((role) => role.value === professional.professional_roles[0])!.label, type: "role" as const }]
                : []),
              ...(!profileSectionsEnabled() && profile.website_url ? [{ label: "Website", type: "link" as const, href: profile.website_url }] : []),
            ]}
            name={profile.display_name}
            tone="professional"
            tabs={isOwner ? <OwnProfileTabs baseHref={`/professionals/${profile.id}${preview ? "?applicantPreview=1" : ""}`} selection={selection} /> : <PublicProfileTabs baseHref={`/professionals/${profile.id}${preview ? "?applicantPreview=1" : ""}`} selection={selection} />}
            typeLabel="Professional"
          />



          <div className="flex min-w-0 flex-col gap-torch-16" id="profile-tab-content">
            {selection.tab === "activity" ? <ProfileActivityContent supabase={supabase} targetId={profile.id} baseHref={`/professionals/${profile.id}${preview ? "?applicantPreview=1" : ""}`} selection={selection} isOwner={isOwner} actor={{name:profile.display_name,avatarUrl:profile.avatar_url,href:`/professionals/${profile.id}`}} viewer={appShellAuth?{name:appShellAuth.displayName,avatarUrl:appShellAuth.avatarUrl,href:appShellAuth.publicProfileHref??"/",headline:appShellAuth.headline}:undefined} /> : !isOwner || selection.tab === "about" ? <>
              <PublicProfileAboutCard description={profile.bio} editAction={isOwner && profileSectionsEnabled() ? <ProfileHeaderEditor about values={identity} bio={profile.bio??""}/> : undefined} editHref={isOwner ? "/profile/edit#bio" : undefined} />
              {profileSectionsEnabled() ? <ProfileSkillsSections key={JSON.stringify([professional?.professional_roles,professional?.skill_declarations,(professional as ProfessionalProfileRow & {products?:string[]})?.products])} roles={professional?.professional_roles??[]} declarations={mergeSavedSkills(professional?.skill_declarations,professional??{})} products={(professional as ProfessionalProfileRow & {products?:string[]})?.products??[]} isOwner={isOwner}/> : professionalSkillsEnabled() ? <ProfessionalSkillsCard roles={professional?.professional_roles ?? []} declarations={mergeSavedSkills(professional?.skill_declarations, professional ?? {})} isOwner={isOwner} /> : null}

              {profileExperienceEnabled() ? <ProfileExperienceSection key={"experience:" + JSON.stringify(professional?.experience_entries ?? [])} entries={experienceSchema.parse(professional?.experience_entries ?? [])} isOwner={isOwner} /> : null}

              {profileEducationEnabled() ? <ProfileEducationSection key={"education:" + JSON.stringify(professional?.education_entries ?? [])} entries={educationSchema.parse(professional?.education_entries ?? [])} isOwner={isOwner} /> : null}

              {isOwner && profileSectionsEnabled() ? <ProfileCompletedCourses supabase={supabase} ownerId={profile.id}/> : null}
              {!profileSectionsEnabled() && professionalDetails.length ? (
                <PublicProfileSectionCard title="Professional details">
                  <div className="grid gap-torch-16 text-sm torch-wide:grid-cols-2">
                    {professionalDetails.map((detail) => (
                      <div key={detail.label}>
                        <p className="font-semibold text-torch-ink">{detail.label}</p>
                        <div className="mt-torch-4 text-weldoo-muted [overflow-wrap:anywhere]">{detail.value}</div>
                      </div>
                    ))}
                  </div>
                </PublicProfileSectionCard>
              ) : null}

            </> : <OwnProfileTabContent
              supabase={supabase} ownerId={profile.id} profileType="professional"
              baseHref={`/professionals/${profile.id}${preview ? "?applicantPreview=1" : ""}`} selection={selection}
            />}
          </div>

        </div>
        {isOwner ? <ProfileOwnerSidebar supabase={supabase} profileId={profile.id} completeness={professionalCompleteness({avatarUrl:profile.avatar_url,bio:profile.bio,experience:professional?.experience_entries,education:professional?.education_entries,certifications:professional?.certifications,currentStatus:savedProfileStatus(profileStatusEnabled()?professional?.current_status:undefined,professional?.availability)})} /> : <ProfilePeopleSidebar supabase={supabase} viewerId={user?.id} targetId={profile.id} />}
        </div>
      </main>
    </ProfileFrame>
  );
}
