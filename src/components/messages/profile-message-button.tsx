import Link from "next/link";

type ProfileMessageButtonProps = { canMessage: boolean; recipientName: string; recipientProfileId: string; fullWidth?: boolean; showUnavailable?: boolean };

// Opening Messages is read-only. The inbox rechecks the connection and resolves
// its existing conversation; no empty thread or first message is created here.
export function ProfileMessageButton({ canMessage, recipientName, recipientProfileId, fullWidth = false, showUnavailable = false }: ProfileMessageButtonProps) {
  if (!canMessage) return showUnavailable ? <button aria-label={`Message ${recipientName}`} className={`inline-flex min-h-11 items-center justify-center gap-torch-8 rounded-full border-[1.5px] border-weldoo-indigo px-torch-16 text-size-meta font-semibold text-weldoo-indigo opacity-45 ${fullWidth ? "w-full" : ""}`} disabled title="Connect first to send messages" type="button"><svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="1.8"/></svg>Message</button> : null;
  return <Link aria-label={`Message ${recipientName}`} className={`inline-flex min-h-11 items-center justify-center gap-torch-8 rounded-full border-[1.5px] border-weldoo-indigo bg-transparent text-size-meta font-semibold tracking-[-0.01em] text-weldoo-indigo transition hover:bg-weldoo-indigo/[0.05] ${fullWidth ? "w-full px-torch-8" : "px-torch-16"}`} href={`/messages?recipient=${encodeURIComponent(recipientProfileId)}`} prefetch={false}>
    <svg aria-hidden="true" className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1-2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
    Message
  </Link>;
}
