import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "success" | "info" | "warning" | "neutral" | "new" | "offer" | "in-person" | "virtual";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
};

const variants: Record<BadgeVariant, string> = {
  default: "torch-badge-role", success: "torch-badge-success",
  info: "torch-badge-role", warning: "torch-badge-warning", neutral: "torch-badge-neutral",
  new: "torch-badge-new", offer: "torch-badge-offer",
  "in-person": "torch-badge-in-person", virtual: "torch-badge-virtual",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "torch-badge",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
