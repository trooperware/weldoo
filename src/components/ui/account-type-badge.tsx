import type { Enums } from "@/types/database";

const badges: Partial<Record<Enums<"profile_type">, { label: string; className: string }>> = {
  professional: { label: "Professional", className: "torch-type-tag-pro" },
  company: { label: "Company", className: "torch-type-tag-co" },
  training_provider: { label: "School", className: "torch-type-tag-sch" },
};

// Account type tag shown next to author names and in profile headers.
export function AccountTypeBadge({ type, className = "" }: { type: Enums<"profile_type"> | null | undefined; className?: string }) {
  const badge = type ? badges[type] : undefined;
  if (!badge) return null;
  return <span className={`torch-type-tag ${badge.className} ${className}`.trim()}>{badge.label}</span>;
}
