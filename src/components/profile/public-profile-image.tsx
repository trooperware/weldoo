"use client";

import { PublicImage } from "@/components/ui/public-image";
import { useState, type CSSProperties, type ReactNode } from "react";

export function PublicProfileImage({
  className,
  fallback = null,
  src,
  style,
  width = 1080,
  height = 720,
  sizes = "(max-width: 760px) 100vw, 640px",
}: {
  className: string;
  width?: number;
  height?: number;
  sizes?: string;
  style?: CSSProperties;
  fallback?: ReactNode;
  src?: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return fallback;

  return (
    <PublicImage width={width} height={height} sizes={sizes}
      alt=""
      className={className}
      onError={() => setFailedSrc(src)}
      ref={(image) => {
        // A cached failure can finish before React attaches the error handler.
        if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
      }}
      src={src}
      style={style}
    />
  );
}
