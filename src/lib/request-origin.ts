/** Match the browser origin to the HTTP authority. Next may normalize local URLs. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  const url = new URL(request.url);
  const host = request.headers.get("host");
  if (!host) return origin === url.origin;
  // Do not trust forwarding headers or accept paths/credentials in an authority.
  if (/[\s,/@\\?#]/.test(host)) return false;
  try {
    return origin === new URL(`${url.protocol}//${host}`).origin;
  } catch {
    return false;
  }
}
