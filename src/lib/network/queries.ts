import { organisationDetailsColumns, organisationDetailsEnabled } from "@/lib/profile/organisation";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/types/database";
import { profileStatusColumns, savedProfileStatus } from "@/lib/profile/status";
import { availabilityLabel } from "@/lib/constants/profile-skills";
import { hasProfessionalFilters, normalizeNetworkFilters, unavailableNetworkFilters, type NetworkDirectoryFilters } from "@/lib/network/filters";
import { matchesProfessionalFilters } from "@/lib/network/professional-filter-match";
import { professionalDetailsColumns, professionalSkillsEnabled } from "@/lib/profile/skills";
import { attachMutualConnectionCounts } from "@/lib/network/mutual-connections";

export const NETWORK_PAGE_SIZE = 12;
export const NETWORK_INVITATIONS_PAGE_SIZE = 20;

type ProfessionalProfileRow = Tables<"professional_profiles">;
type ProfileRow = Tables<"profiles">;
type CompanyRow = Tables<"companies">;
type TrainingProviderRow = Tables<"training_providers">;
type ConnectionRow = Tables<"connections">;
type ProfessionalDirectoryProfile = Pick<ProfileRow, "avatar_url" | "cover_url" | "created_at" | "display_name" | "headline" | "id" | "location">;

export type { NetworkDirectoryFilters } from "@/lib/network/filters";

export type NetworkDirectoryItem = {
  avatarUrl: string | null;
  canConnect: boolean;
  connectionId: string | null;
  connectionStatus: "none" | "pending_sent" | "pending_received" | "accepted";
  coverUrl: string | null;
  createdAt: string;
  description: string | null;
  href: string;
  id: string;
  initials: string;
  location: string | null;
  name: string;
  organisationName?: string | null;
  mutualCount?: number | null;
  statusLabel: string | null;
  tags: string[];
  targetProfileId: string;
  type: "professional" | "company" | "training_provider";
  typeLabel: string;
};

type DirectoryQueryResult = {
  items: NetworkDirectoryItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type NetworkInvitationItem = {
  avatarUrl: string | null;
  connectionId: string;
  createdAt: string;
  initials: string;
  message: string | null;
  name: string;
  profileId: string;
  role: string;
  href?: string | null;
  canAccept?: boolean;
  mutualCount?: number | null;
};

export type NetworkInvitationsResult = {
  received: NetworkInvitationItem[];
  sent: NetworkInvitationItem[];
  receivedCount: number;
  sentCount: number;
};

export type ConnectionActionState = Pick<
  NetworkDirectoryItem,
  "canConnect" | "connectionId" | "connectionStatus" | "targetProfileId"
>;

function compactTags(values: Array<string | null | undefined>, limit = 4) {
  return values
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => value.replaceAll("_", " "))
    .slice(0, limit);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part.slice(0, 1).toUpperCase()).join("") || "W";
}

function profileToInvitationItem(
  connection: Pick<
    ConnectionRow,
    "created_at" | "id" | "message" | "recipient_profile_id" | "requester_profile_id"
  >,
  profile: Pick<ProfileRow, "avatar_url" | "display_name" | "headline" | "id" | "location">,
): NetworkInvitationItem {
  return {
    avatarUrl: profile.avatar_url,
    connectionId: connection.id,
    createdAt: connection.created_at,
    initials: getInitials(profile.display_name),
    message: connection.message,
    name: profile.display_name,
    profileId: profile.id,
    role: profile.headline ?? profile.location ?? "Weldoo member",
  };
}

function normalizeFilter(value?: string) {
  const normalized = value?.trim();
  return normalized ? normalized.slice(0, 120) : undefined;
}

function normalizeLike(value: string) {
  return `%${value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_").replaceAll("*", "\\*")}%`;
}

function emptyResult<T>() {
  return {
    count: 0,
    data: [] as T[],
    error: null,
  };
}

function professionalToItem(
  profile: Pick<
    ProfileRow,
    "avatar_url" | "cover_url" | "created_at" | "display_name" | "headline" | "id" | "location"
  >,
  details: ProfessionalProfileRow | null,
): NetworkDirectoryItem {
  return {
    avatarUrl: profile.avatar_url,
    canConnect: false,
    connectionId: null,
    connectionStatus: "none",
    coverUrl: profile.cover_url,
    createdAt: profile.created_at,
    description: profile.headline,
    href: `/professionals/${profile.id}`,
    id: profile.id,
    initials: getInitials(profile.display_name),
    location: profile.location,
    name: profile.display_name,
    statusLabel: savedProfileStatus(details?.current_status,details?.availability)==="open_to_work"?"Open to work":savedProfileStatus(details?.current_status,details?.availability)==="hiring"?"Hiring":null,
    tags: compactTags([
      details?.availability ? availabilityLabel(details.availability) : null,
      ...(details?.welding_processes ?? []),
      ...(details?.materials ?? []),
    ]),
    targetProfileId: profile.id,
    type: "professional",
    typeLabel: "Professional",
  };
}

function companyToItem(company: CompanyRow): NetworkDirectoryItem {
  return {
    avatarUrl: company.logo_url,
    canConnect: false,
    connectionId: null,
    connectionStatus: "none",
    coverUrl: company.cover_url,
    createdAt: company.created_at,
    description: company.sector,
    href: `/companies/${company.id}`,
    id: company.id,
    initials: getInitials(company.name),
    location: company.location,
    name: company.name,
    organisationName: company.name,
    statusLabel: company.current_status === "hiring" ? "Hiring" : null,
    tags: compactTags([company.sector, company.company_size]),
    targetProfileId: company.owner_profile_id,
    type: "company",
    typeLabel: "Company",
  };
}

function trainingProviderToItem(provider: TrainingProviderRow): NetworkDirectoryItem {
  return {
    avatarUrl: provider.logo_url,
    canConnect: false,
    connectionId: null,
    connectionStatus: "none",
    coverUrl: provider.cover_url,
    createdAt: provider.created_at,
    description: provider.training_types.length
      ? provider.training_types.join(", ")
      : "Training provider",
    href: `/training-providers/${provider.id}`,
    id: provider.id,
    initials: getInitials(provider.name),
    location: provider.location,
    name: provider.name,
    organisationName: provider.name,
    statusLabel: provider.current_status === "hiring" ? "Hiring" : null,
    tags: compactTags(provider.training_types),
    targetProfileId: provider.owner_profile_id,
    type: "training_provider",
    typeLabel: "Training provider",
  };
}

export async function getConnectionActionState(
  supabase: SupabaseClient<Database>,
  currentProfileId: string | null | undefined,
  targetProfileId: string,
): Promise<ConnectionActionState> {
  const connectionState: ConnectionActionState = {
    canConnect: Boolean(currentProfileId && currentProfileId !== targetProfileId),
    connectionId: null,
    connectionStatus: "none",
    targetProfileId,
  };

  if (!currentProfileId || currentProfileId === targetProfileId) {
    return connectionState;
  }

  const { data, error } = await supabase
    .from("connections")
    .select("id, requester_profile_id, status")
    .or(
      `and(requester_profile_id.eq.${currentProfileId},recipient_profile_id.eq.${targetProfileId}),and(requester_profile_id.eq.${targetProfileId},recipient_profile_id.eq.${currentProfileId})`,
    )
    .in("status", ["pending", "accepted"])
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);

  const connection = data as Pick<
    Tables<"connections">,
    "id" | "requester_profile_id" | "status"
  > | null;

  if (!connection) {
    return connectionState;
  }

  return {
    ...connectionState,
    connectionId: connection.id,
    connectionStatus:
      connection.status === "accepted"
        ? "accepted"
        : connection.requester_profile_id === currentProfileId
          ? "pending_sent"
          : "pending_received",
  };
}

export async function getNetworkInvitations(
  supabase: SupabaseClient<Database>,
  currentProfileId: string | null | undefined,
  options: { page?: number; summary?: boolean } = {},
): Promise<NetworkInvitationsResult> {
  if (!currentProfileId) {
    return { received: [], sent: [], receivedCount: 0, sentCount: 0 };
  }

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const size = options.summary ? 3 : NETWORK_INVITATIONS_PAGE_SIZE;
  const start = options.summary ? 0 : (page - 1) * size;

  async function readPending(direction:"recipient_profile_id"|"requester_profile_id"){
    const query=()=>supabase.from("connections")
      .select("id, requester_profile_id, recipient_profile_id, message, created_at",{count:"exact"})
      .eq(direction,currentProfileId!).eq("status","pending")
      .order("created_at",{ascending:false}).order("id",{ascending:false});
    const result=await query().range(start,start+size-1);
    // One tab can have many pages while the other has none. PostgREST returns
    // 416 for its exhausted range; read that direction's count without losing
    // the valid page of the selected direction.
    if(result.error?.code==="PGRST103"&&start>0){
      const countResult=await query().range(0,0);
      return {...countResult,data:countResult.error?null:[]};
    }
    return result;
  }
  const [receivedResult,sentResult]=await Promise.all([readPending("recipient_profile_id"),readPending("requester_profile_id")]);

  if (receivedResult.error) throw new Error(receivedResult.error.message);
  if (sentResult.error) throw new Error(sentResult.error.message);

  const receivedConnections = (receivedResult.data ?? []) as Array<
    Pick<
      ConnectionRow,
      "created_at" | "id" | "message" | "recipient_profile_id" | "requester_profile_id"
    >
  >;
  const sentConnections = (sentResult.data ?? []) as Array<
    Pick<
      ConnectionRow,
      "created_at" | "id" | "message" | "recipient_profile_id" | "requester_profile_id"
    >
  >;
  const profileIds = [
    ...receivedConnections.map((connection) => connection.requester_profile_id),
    ...sentConnections.map((connection) => connection.recipient_profile_id),
  ];
  const uniqueProfileIds = [...new Set(profileIds)];

  if (!uniqueProfileIds.length) {
    return { received: [], sent: [], receivedCount: receivedResult.count ?? 0, sentCount: sentResult.count ?? 0 };
  }

  const { data: profileRows, error: profilesError } = await supabase
    .from("profiles")
    .select("id, display_name, headline, location, avatar_url, profile_type")
    .in("id", uniqueProfileIds).eq("status", "active").eq("onboarding_completed", true);

  if (profilesError) throw new Error(profilesError.message);

  type InvitationProfile = Pick<ProfileRow, "avatar_url" | "display_name" | "headline" | "id" | "location" | "profile_type">;
  const availableProfiles = (profileRows ?? []) as InvitationProfile[];
  const profilesById = availableProfiles.reduce<Record<string, InvitationProfile>>(
    (accumulator, profile) => {
      accumulator[profile.id] = profile;
      return accumulator;
    },
    {},
  );

  const links = new Map(availableProfiles.filter((profile) => profile.profile_type === "professional").map((profile) => [profile.id, `/professionals/${profile.id}`]));
  const companyOwners = availableProfiles.filter((profile) => profile.profile_type === "company").map((profile) => profile.id);
  const schoolOwners = availableProfiles.filter((profile) => profile.profile_type === "training_provider").map((profile) => profile.id);
  const entities = await Promise.all([
    companyOwners.length ? supabase.from("companies").select("id, owner_profile_id").in("owner_profile_id", companyOwners).order("created_at", { ascending: true }).order("id", { ascending: true }) : Promise.resolve(emptyResult<CompanyRow>()),
    schoolOwners.length ? supabase.from("training_providers").select("id, owner_profile_id").in("owner_profile_id", schoolOwners).order("created_at", { ascending: true }).order("id", { ascending: true }) : Promise.resolve(emptyResult<TrainingProviderRow>()),
  ]);
  entities.forEach((result, index) => {
    if (result.error) throw new Error(result.error.message);
    for (const row of (result.data ?? []) as { id: string; owner_profile_id: string }[]) {
      if (!links.has(row.owner_profile_id)) links.set(row.owner_profile_id, `/${index === 0 ? "companies" : "training-providers"}/${row.id}`);
    }
  });
  function invitationItem(connection: typeof receivedConnections[number], profileId: string): NetworkInvitationItem {
    const profile = profilesById[profileId];
    return profile ? { ...profileToInvitationItem(connection, profile), href: links.get(profileId) ?? null, canAccept: true } : {
      connectionId: connection.id, createdAt: connection.created_at, message: connection.message,
      avatarUrl: null, initials: "?", name: "Unavailable member", role: "This profile is no longer available.", profileId, href: null, canAccept: false,
    };
  }
  const result: NetworkInvitationsResult = {
    received: receivedConnections
      .map((connection) => invitationItem(connection, connection.requester_profile_id)),
    sent: sentConnections
      .map((connection) => invitationItem(connection, connection.recipient_profile_id)),
    receivedCount: receivedResult.count ?? 0,
    sentCount: sentResult.count ?? 0,
  };
  await attachMutualConnectionCounts(supabase, [...result.received, ...result.sent].filter((item) => item.canAccept), (item) => item.profileId);
  return result;
}

export async function getNetworkDirectoryPage(
  supabase: SupabaseClient<Database>,
  page: number,
  filters: NetworkDirectoryFilters = {},
  currentProfileId?: string | null,
): Promise<DirectoryQueryResult> {
  const normalized = normalizeNetworkFilters(filters);
  if (normalized.invalid) throw new Error("Invalid Network filters.");
  filters = normalized.filters;
  const structuredEnabled = professionalSkillsEnabled();
  if (unavailableNetworkFilters(filters, structuredEnabled, organisationDetailsEnabled())) throw new Error("These profile filters are not available yet.");
  const professionalFilters = hasProfessionalFilters(filters);
  const normalizedPage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const fetchLimit = normalizedPage * NETWORK_PAGE_SIZE;
  const query = normalizeFilter(filters.query);
  const location = normalizeFilter(filters.location);

  const types = [filters.type ?? "all"].flat() as string[];

  const includeProfessionals = (types.includes("all") || types.includes("professional")) && !filters.businessType?.length;
  const includeCompanies =
    (types.includes("all") || types.includes("company")) && !professionalFilters;
  const includeTrainingProviders =
    (types.includes("all") || types.includes("training_provider")) &&
    !professionalFilters;

  let professionalProfilesQuery = supabase
    .from("profiles")
    .select("id, display_name, headline, location, avatar_url, cover_url, created_at", {
      count: "exact",
    })
    .eq("profile_type", "professional")
    .eq("status", "active")
    .eq("onboarding_completed", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(fetchLimit);

  if (currentProfileId) {
    professionalProfilesQuery = professionalProfilesQuery.neq("id", currentProfileId);
  }

  if (query) {
    const like = JSON.stringify(normalizeLike(query));
    professionalProfilesQuery = professionalProfilesQuery.or(
      `display_name.ilike.${like},headline.ilike.${like},location.ilike.${like}`,
    );
  }
  if (location) {
    professionalProfilesQuery = professionalProfilesQuery.ilike(
      "location",
      normalizeLike(location),
    );
  }

  let professionalDetailsRows: ProfessionalProfileRow[] = [];
  async function loadProfessionals() {
    if (!includeProfessionals) return emptyResult<ProfessionalDirectoryProfile>();
    if (!professionalFilters) return await professionalProfilesQuery;

    // Filter authorized candidates in bounded batches. JSON and legacy values are
    // compared literally, so custom commas/quotes never enter PostgREST grammar.
    // Read every candidate batch to keep counts and later pages complete.
    const rows: ProfessionalDirectoryProfile[] = [];
    let count = 0;
    const batchSize = 200;
    for (let offset = 0; ; offset += batchSize) {
      const batch = await professionalProfilesQuery.range(offset, offset + batchSize - 1);
      if (batch.error) throw new Error(batch.error.message);
      const candidates = (batch.data ?? []) as ProfessionalDirectoryProfile[];
      if (!candidates.length) break;
      const detailsResult = await supabase.from("professional_profiles")
        .select(professionalDetailsColumns())
        .in("profile_id", candidates.map((profile) => profile.id));
      if (detailsResult.error) throw new Error(detailsResult.error.message);
      const byId = new Map(((detailsResult.data ?? []) as unknown as ProfessionalProfileRow[]).map((row) => [row.profile_id, row]));
      for (const profile of candidates) {
        const details = byId.get(profile.id);
        if (!details || !matchesProfessionalFilters(details, filters, structuredEnabled)) continue;
        count++;
        if (rows.length < fetchLimit) { rows.push(profile); professionalDetailsRows.push(details); }
      }
      if (candidates.length < batchSize) break;
    }
    return { data: rows, count, error: null };
  }

  let companiesQuery = supabase
    .from("companies")
    .select(
      profileStatusColumns(organisationDetailsColumns("id, owner_profile_id, name, sector, company_size, location, description, website_url, contact_email, logo_url, cover_url, created_at, updated_at")),
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(fetchLimit);

  if(filters.businessType?.length)companiesQuery=companiesQuery.overlaps("business_types",filters.businessType);

  if (currentProfileId) companiesQuery = companiesQuery.neq("owner_profile_id", currentProfileId);

  if (query) {
    const like = JSON.stringify(normalizeLike(query));
    companiesQuery = companiesQuery.or(
      `name.ilike.${like},sector.ilike.${like},location.ilike.${like},description.ilike.${like}`,
    );
  }
  if (location) {
    companiesQuery = companiesQuery.ilike("location", normalizeLike(location));
  }

  let trainingProvidersQuery = supabase
    .from("training_providers")
    .select(
      profileStatusColumns(organisationDetailsColumns("id, owner_profile_id, name, location, description, website_url, contact_email, training_types, logo_url, cover_url, created_at, updated_at")),
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(fetchLimit);

  if(filters.businessType?.length)trainingProvidersQuery=trainingProvidersQuery.overlaps("business_types",filters.businessType);

  if (currentProfileId) trainingProvidersQuery = trainingProvidersQuery.neq("owner_profile_id", currentProfileId);

  if (query) {
    const like = JSON.stringify(normalizeLike(query));
    trainingProvidersQuery = trainingProvidersQuery.or(
      `name.ilike.${like},location.ilike.${like},description.ilike.${like}`,
    );
  }
  if (location) {
    trainingProvidersQuery = trainingProvidersQuery.ilike(
      "location",
      normalizeLike(location),
    );
  }

  const [
    professionalProfilesResult,
    companiesResult,
    trainingProvidersResult,
  ] = await Promise.all([
    loadProfessionals(),
    includeCompanies ? companiesQuery : Promise.resolve(emptyResult<CompanyRow>()),
    includeTrainingProviders
      ? trainingProvidersQuery
      : Promise.resolve(emptyResult<TrainingProviderRow>()),
  ]);

  if (professionalProfilesResult.error) {
    throw new Error(professionalProfilesResult.error.message);
  }
  if (companiesResult.error) {
    throw new Error(companiesResult.error.message);
  }
  if (trainingProvidersResult.error) {
    throw new Error(trainingProvidersResult.error.message);
  }

  const professionalProfileRows = (professionalProfilesResult.data ?? []) as Array<
    Pick<
      ProfileRow,
      "avatar_url" | "cover_url" | "created_at" | "display_name" | "headline" | "id" | "location"
    >
  >;
  const shouldLoadVisibleProfessionalDetails =
    includeProfessionals &&
    !professionalFilters &&
    professionalProfileRows.length > 0;

  if (shouldLoadVisibleProfessionalDetails) {
    const { data: visibleDetailsData, error: visibleDetailsError } = await supabase
      .from("professional_profiles")
      .select(professionalDetailsColumns())
      .in(
        "profile_id",
        professionalProfileRows.map((profile) => profile.id),
      );

    if (visibleDetailsError) {
      throw new Error(visibleDetailsError.message);
    }

    professionalDetailsRows = (visibleDetailsData ?? []) as ProfessionalProfileRow[];
  }

  const professionalDetailsById = professionalDetailsRows.reduce<
    Record<string, ProfessionalProfileRow>
  >((accumulator, profile) => {
    accumulator[profile.profile_id] = profile;
    return accumulator;
  }, {});
  const professionals = professionalProfileRows.map((profile) =>
    professionalToItem(profile, professionalDetailsById[profile.id] ?? null),
  );

  const companies = ((companiesResult.data ?? []) as CompanyRow[]).map(companyToItem);
  const trainingProviders = (
    (trainingProvidersResult.data ?? []) as TrainingProviderRow[]
  ).map(trainingProviderToItem);

  const allItems = [...professionals, ...companies, ...trainingProviders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id.localeCompare(a.id),
  );
  const browsableItems = currentProfileId
    ? allItems.filter((item) => item.targetProfileId !== currentProfileId)
    : allItems;
  const visibleItems = browsableItems.slice(
    (normalizedPage - 1) * NETWORK_PAGE_SIZE,
    (normalizedPage - 1) * NETWORK_PAGE_SIZE + NETWORK_PAGE_SIZE,
  );

  if (currentProfileId && visibleItems.length) {
    const targetProfileIds = visibleItems
      .map((item) => item.targetProfileId)
      .filter((targetProfileId) => targetProfileId !== currentProfileId);

    if (targetProfileIds.length) {
      const { data, error } = await supabase
        .from("connections")
        .select("id, requester_profile_id, recipient_profile_id, status")
        .or(
          `and(requester_profile_id.eq.${currentProfileId},recipient_profile_id.in.(${targetProfileIds.join(",")})),and(recipient_profile_id.eq.${currentProfileId},requester_profile_id.in.(${targetProfileIds.join(",")}))`,
        )
        .in("status", ["pending", "accepted"]);

      if (error) {
        throw new Error(error.message);
      }

      const connectionsByProfileId = ((data ?? []) as Array<{
        id: string;
        recipient_profile_id: string;
        requester_profile_id: string;
        status: "accepted" | "pending";
      }>).reduce<
        Record<
          string,
          {
            id: string;
            recipient_profile_id: string;
            requester_profile_id: string;
            status: "accepted" | "pending";
          }
        >
      >((accumulator, connection) => {
        const otherProfileId =
          connection.requester_profile_id === currentProfileId
            ? connection.recipient_profile_id
            : connection.requester_profile_id;
        accumulator[otherProfileId] = connection;
        return accumulator;
      }, {});

      visibleItems.forEach((item) => {
        item.canConnect = item.targetProfileId !== currentProfileId;
        const connection = connectionsByProfileId[item.targetProfileId];

        if (!connection) return;

        item.connectionId = connection.id;
        if (connection.status === "accepted") {
          item.connectionStatus = "accepted";
          return;
        }

        item.connectionStatus =
          connection.requester_profile_id === currentProfileId
            ? "pending_sent"
            : "pending_received";
      });

    }

    visibleItems.forEach((item) => {
      if (item.targetProfileId !== currentProfileId) {
        item.canConnect = true;
      }
    });
    await attachMutualConnectionCounts(supabase, visibleItems, (item) => item.targetProfileId);
  }

  const professionalCount = professionalProfilesResult.count ?? 0;
  const totalCount = Math.max(
    0,
    professionalCount +
      (companiesResult.count ?? 0) +
      (trainingProvidersResult.count ?? 0),
  );
  const totalPages = Math.max(1, Math.ceil(totalCount / NETWORK_PAGE_SIZE));
  return {
    items: visibleItems,
    page: normalizedPage,
    pageSize: NETWORK_PAGE_SIZE,
    totalCount,
    totalPages,
  };
}
