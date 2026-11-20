import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "create";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variants: Record<ButtonVariant, string> = {
  primary: "torch-button-primary",
  secondary: "torch-button-secondary",
  ghost: "torch-button-ghost",
  danger: "torch-button-danger",
  create: "torch-button-create",
};
const sizes: Record<ButtonSize, string> = {
  sm: "torch-button-sm",
  md: "torch-button-md",
  lg: "torch-button-lg",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "torch-button",
        variants[variant],
        sizes[size],
        className,
      )}
      type={type}
      {...props}
    />
  );
}
