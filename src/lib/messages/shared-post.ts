/** Stored as a canonical internal link so existing messaging/RLS remains authoritative. */
export function sharedPostMessage(postId: string) { return `Shared a post: /posts/${postId}`; }
export function sharedPostId(body: string): string | null {
  return /^Shared a post: \/posts\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(body)?.[1]?.toLowerCase() ?? null;
}
