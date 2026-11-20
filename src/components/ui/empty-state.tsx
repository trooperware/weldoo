import type { ReactNode } from "react";

type EmptyStateProps = {
  action?: ReactNode;
  description: string;
  icon?: ReactNode;
  title: string;
  variant?: "full" | "inline" | "no-results";
};
export function EmptyState({ action, description, icon, title, variant = "full" }: EmptyStateProps) {
  return <div className={`torch-empty-state ${variant}`}>
    {variant === "full" ? <div className="torch-empty-icon" aria-hidden="true">{icon ?? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h16v16H4zM8 9h8M8 13h5"/></svg>}</div> : null}
    <h2>{title}</h2><p>{description}</p>{action ? <div className="torch-empty-action">{action}</div> : null}
  </div>;
}
