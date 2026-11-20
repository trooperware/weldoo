import Image from "next/image";
import type { ComponentProps } from "react";

/** Only public images from our production Storage are sent through the optimizer. */
export function PublicImage({ src, alt, width = 1080, height = 720, ...props }: Omit<ComponentProps<typeof Image>, "src"> & { src: string }) {
  let optimize = false;
  try {
    const url = new URL(src);
    optimize = url.origin === "https://wukwwzuoqqectjpknkds.supabase.co" && url.pathname.startsWith("/storage/v1/object/public/") && !url.search;
  } catch { /* Local previews and authenticated resources keep their existing URL. */ }
  return <Image {...props} alt={alt} src={src} width={width} height={height} unoptimized={!optimize} />;
}
