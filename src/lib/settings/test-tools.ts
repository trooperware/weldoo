// Test-account tools reset or delete data with the service role. They must
// never be reachable by real members, so they need an explicit opt-in and are
// always off on the Vercel production environment.
export function testAccountToolsEnabled() {
  if (process.env.VERCEL_ENV === "production") return false;
  return process.env.WELDOO_TEST_ACCOUNT_TOOLS_ENABLED === "true";
}
