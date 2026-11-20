const publicAssets = new Set([
  "/file.svg", "/globe.svg", "/next.svg", "/vercel.svg", "/window.svg",
  "/fonts/albert-sans/albert-sans-latin.woff2",
  "/fonts/albert-sans/albert-sans-latin-ext.woff2",
]);
export const PRIVATE_CACHE_CONTROL = "private, no-store, max-age=0";
export const PUBLIC_IMAGE_CACHE_SECONDS = "604800";

/** Only known static assets may be public. Routes and authenticated files remain private. */
export function responseCacheControl(pathname: string, siteProtected: boolean) {
  if (pathname.startsWith("/_next/static/")) return null; // Next owns hashed immutable assets.
  if (!siteProtected && publicAssets.has(pathname)) return "public, max-age=604800";
  return PRIVATE_CACHE_CONTROL;
}
