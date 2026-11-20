import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  icon: ReactNode;
  count?: number;
};

export function IconButton({
  className,
  icon,
  label,
  count,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      className={cn(
        "torch-icon-button",
        className,
      )}
      title={label}
      type={type}
      {...props}
    >
      {icon}
      {count !== undefined && count > 0 ? <span aria-hidden="true" className="torch-icon-count">{count > 99 ? "99+" : count}</span> : null}
    </button>
  );
}
