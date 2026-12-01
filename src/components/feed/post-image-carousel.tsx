"use client";

import { PublicImage } from "@/components/ui/public-image";
import { useState } from "react";

type PostImageCarouselProps = {
  imageUrls: string[];
};

export function PostImageCarousel({ imageUrls }: PostImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const safeImages = imageUrls.filter(Boolean);

  const visibleIndex = Math.min(currentIndex, Math.max(0, safeImages.length - 1));

  if (safeImages.length === 0) return null;

  if (safeImages.length === 1) {
    return (
      <PublicImage sizes="(max-width: 760px) 100vw, 640px" style={{ height: "auto" }}
        alt="Photo attached to this post"
        className="mt-torch-6 block max-h-[420px] w-full object-cover"
        decoding="async"
        loading="lazy"
        src={safeImages[0]}
      />
    );
  }

  const goTo = (index: number) => {
    setCurrentIndex(Math.max(0, Math.min(index, safeImages.length - 1)));
  };

  return (
    <div aria-label="Post photos" aria-roledescription="carousel" role="region" className="relative mt-torch-6 overflow-hidden">
      <div className="relative overflow-hidden">
        <div
          className="flex transition-transform duration-torch-slow ease-out"
          style={{ transform: `translateX(-${visibleIndex * 100}%)` }}
        >
          {safeImages.map((imageUrl, index) => (
                  <PublicImage sizes="(max-width: 760px) 100vw, 640px" style={{ height: "auto" }}
              alt={`Photo ${index + 1} of ${safeImages.length} attached to this post`}
              aria-hidden={index !== visibleIndex}
              className="max-h-[420px] w-full min-w-full flex-shrink-0 object-cover"
              decoding="async"
              key={`${imageUrl}:${index}`}
              loading="lazy"
              src={imageUrl}
            />
          ))}
        </div>
        <button
          aria-label="Previous image"
          className="absolute left-2.5 top-1/2 z-torch-raised flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-black/55 text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-30"
          disabled={visibleIndex === 0}
          onClick={() => goTo(visibleIndex - 1)}
          type="button"
        >
          <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
            <polyline
              points="15 18 9 12 15 6"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          </svg>
        </button>
        <button
          aria-label="Next image"
          className="absolute right-2.5 top-1/2 z-torch-raised flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-black/55 text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-30"
          disabled={visibleIndex === safeImages.length - 1}
          onClick={() => goTo(visibleIndex + 1)}
          type="button"
        >
          <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
            <polyline
              points="9 18 15 12 9 6"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          </svg>
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-1 z-torch-raised flex justify-center gap-0">
        {safeImages.map((imageUrl, index) => (
          <button
            aria-label={`Show image ${index + 1}`}
            aria-current={visibleIndex === index ? "true" : undefined}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0"
            key={`${imageUrl}:${index}`}
            onClick={() => goTo(index)}
            type="button"
          >
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.6)] ${visibleIndex === index ? "bg-white" : "bg-white/40"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
