import { getSafeRedirectPath } from "./redirects";

const publicFiles = new Set([
  "/favicon.ico", "/robots.txt", "/sitemap.xml",
  "/file.svg", "/globe.svg", "/next.svg", "/vercel.svg", "/window.svg",
  "/fonts/albert-sans/albert-sans-latin.woff2",
  "/fonts/albert-sans/albert-sans-latin-ext.woff2",
]);

/** Page navigation requires membership; APIs keep their own authorization. */
export function pageRequiresSession(pathname: string) {
  return !(pathname === "/auth" || pathname.startsWith("/auth/") ||
    pathname === "/api" || pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") || pathname === "/site-access" ||
    publicFiles.has(pathname));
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
