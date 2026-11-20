import { PublicImage } from "@/components/ui/public-image";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type AvatarProps = HTMLAttributes<HTMLDivElement> & {
  initials: string;
  size?: "sm" | "md" | "lg";
  src?: string | null;
  shape?: "round" | "logo";
};

const sizes = {
  sm: "torch-avatar-sm",
  md: "torch-avatar-md",
  lg: "torch-avatar-lg",
};

export function Avatar({
  className,
  initials,
  size = "md",
  src,
  shape = "round",
  ...props
}: AvatarProps) {
  return (
    <div
      className={cn(
        "torch-avatar",
        shape === "logo" && "torch-avatar-logo",
        sizes[size],
        className,
      )}
      {...props}
    >
      {src ? (
        <span className="absolute inset-0 overflow-hidden rounded-inherit bg-white">
          <PublicImage width={96} height={96} sizes="48px"
            alt=""
            className="block h-full w-full scale-[1.01] object-cover"
            draggable={false}
            src={src}
          />
        </span>
      ) : (
        initials
      )}
    </div>
  );
}
