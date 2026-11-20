import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function MobileFAB({ label, pencil = false, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; pencil?: boolean }) {
  return <button {...props} type={props.type ?? "button"} aria-label={label} className={`torch-mobile-fab ${className}`}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">{pencil ? <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/> : <path d="M12 5v14M5 12h14"/>}</svg></button>;
}
export function MobileCTABar({ children, className = "", inSheet = false }: { children: ReactNode; className?: string; inSheet?: boolean }) {
  return <div className={`torch-mobile-cta ${inSheet ? "in-sheet" : ""} ${className}`}>{children}</div>;
}

export function MobileCreateLink({ label, href }: { label: string; href: string }) { return <Link className="torch-mobile-fab" aria-label={label} href={href} scroll={false}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14M5 12h14"/></svg></Link>; }
