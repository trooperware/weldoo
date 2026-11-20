import type { ReactNode } from "react";

export function ErrorState({ title, description, action, inline = false }: { title: string; description?: string; action?: ReactNode; inline?: boolean }) {
  return <div role="alert" className={inline ? "torch-error-banner" : "torch-error-state torch-empty-state"}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5M12 17v1"/></svg>
    <div><h2>{title}</h2>{description ? <p>{description}</p> : null}{action ? <div className="torch-empty-action">{action}</div> : null}</div>
  </div>;
}
