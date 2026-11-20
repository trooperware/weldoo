import type { NextRequest } from "next/server";

export function getAuthRequestOrigin(request: NextRequest) {
  const url = new URL(request.url);
  // Next may normalize request.url to localhost; retain the visitor's HTTP host.
  const host = request.headers.get("host");
  if (host) url.host = host;
  return url.origin;
}
