// Read exposed schema metadata only. Never print credentials or query member rows.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error("Schema check requires the target Supabase URL and a configured API key.");
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(new URL("/rest/v1/", url), {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/openapi+json" },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Schema metadata returned HTTP ${response.status}.`);
    const schema = await response.json();
    const missing = [];
    for (const [table, columns] of Object.entries({
      professional_profiles: ["professional_roles", "skill_declarations"],
      companies: ["business_types", "current_status"],
      training_providers: ["business_types", "current_status"],
    })) {
      for (const column of columns) if (!schema.definitions?.[table]?.properties?.[column]) missing.push(`${table}.${column}`);
    }
    for (const name of ["save_professional_profile_v21", "save_organisation_profile_v21"]) {
      if (!schema.paths?.[`/rpc/${name}`]) missing.push(`rpc/${name}`);
    }
    console.log(JSON.stringify({
      checkedAt: new Date().toISOString(),
      metadataAccess: process.env.SUPABASE_SERVICE_ROLE_KEY ? "service" : "public",
      schemaContractPresent: missing.length === 0,
      missing,
      localFlags: {
        professional: process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED === "true",
        organisation: process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED === "true",
      },
      note: "Exposed schema only; verify migration history, RLS and grants separately before activation. Public metadata can omit restricted RPCs.",
    }, null, 2));
    if (missing.length) process.exitCode = 2;
  } catch (error) {
    console.error("Schema verification unavailable:", error.cause?.code || error.message);
    process.exitCode = 1;
  }
}
