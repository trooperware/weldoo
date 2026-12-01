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

  function checkImage(image: HTMLImageElement) {
    if (!image.complete) return;
    if (image.naturalWidth === 0) { setFailedSrc(src ?? null); return; }
    if (fallback == null) return;
    // Test placeholders can be valid, opaque, solid-colour images. Show the
    // initials for those too. Cross-origin images that cannot be read stay intact.
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 8;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0, 8, 8);
      const pixels = context.getImageData(0, 0, 8, 8).data;
      // Compression can introduce tiny variations in a solid test image.
      const blank = [0, 1, 2, 3].every(channel => {
        let min = 255, max = 0;
        for (let index = channel; index < pixels.length; index += 4) {
          min = Math.min(min, pixels[index]); max = Math.max(max, pixels[index]);
        }
        return max - min <= 8;
      });
      if (blank) setFailedSrc(src ?? null);
    } catch { /* A tainted canvas must not hide a valid remote avatar. */ }
  }

  return (
    <PublicImage width={width} height={height} sizes={sizes}
      alt=""
      className={className}
      onError={() => setFailedSrc(src)}
      onLoad={(event) => checkImage(event.currentTarget)}
      ref={(image) => {
        // A cached failure can finish before React attaches the error handler.
        if (image?.complete) checkImage(image);
      }}
      src={src}
      style={style}
    />
  );
}
