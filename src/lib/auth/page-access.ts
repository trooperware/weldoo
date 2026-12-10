import { getSafeRedirectPath } from "./redirects";

const publicFiles = new Set([
  "/favicon.ico", "/robots.txt", "/sitemap.xml",
  "/file.svg", "/globe.svg", "/next.svg", "/vercel.svg", "/window.svg",
  "/fonts/albert-sans/albert-sans-latin.woff2",
  "/fonts/albert-sans/albert-sans-latin-ext.woff2",
]);

/** Page navigation requires membership; APIs also check the live user themselves. */
export function pageRequiresSession(pathname: string) {
  return !(pathname === "/auth" || pathname.startsWith("/auth/") ||
    pathname === "/api" || pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") || pathname === "/site-access" ||
    publicFiles.has(pathname));
}

export function apiRequiresSession(pathname: string) {
  return pathname.startsWith("/api/") && pathname !== "/api/dev/health";
}

/** Early refusal only: each API and the database still verify the session. */
export function hasSessionCookie(cookies: { name: string }[]) {
  return cookies.some(({ name }) => /^sb-.+-auth-token(\.\d+)?$/.test(name));
}

export function signInDestination(requestUrl: URL) {
  const destination = new URL(requestUrl);
  // Next's internal RSC cache key is not part of the user's destination.
  destination.searchParams.delete("_rsc");
  const redirectTo = getSafeRedirectPath(destination.pathname + destination.search);
  const login = new URL("/auth/sign-in", requestUrl);
  login.searchParams.set("redirectTo", redirectTo);
  return login;
}
