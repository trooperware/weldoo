import { postVideoUrl } from "@/lib/feed/video";
export function PostVideo({ path }: { path?: string | null }) {
  if (!path) return null;
  return <video aria-label="Video attached to this post" className="block max-h-[520px] w-full bg-black object-contain" controls playsInline preload="metadata" src={postVideoUrl(path)}><track kind="captions"/></video>;
}
