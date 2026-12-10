import type { ReactNode } from "react";
import { PublicProfileImage } from "@/components/profile/public-profile-image";

/**
 * Rendering only: delivery, grouping and timestamps remain owned by the inbox.
 * Small screens show bubbles; wider ones show the prototype's list with avatar, name and time.
 */
export function ChatBubble({ children, outgoing = false, time, name, avatarUrl, sentAt, continued = false }: { children: ReactNode; outgoing?: boolean; time?: string; name?: string; avatarUrl?: string | null; sentAt?: string; continued?: boolean }) {
  return <div className={`torch-chat-message ${outgoing ? "outgoing" : "incoming"}${continued ? " continued" : ""}`}>
    {name ? <>
      <span aria-hidden="true" className="v29-chat-avatar">{continued ? null : <PublicProfileImage className="h-full w-full object-cover" fallback={name.trim().slice(0, 1).toUpperCase() || "W"} src={avatarUrl}/>}</span>
      {continued ? null : <p className="v29-chat-heading"><strong>{name}</strong>{sentAt ? <time>· {sentAt}</time> : null}</p>}
    </> : null}
    <div className="torch-chat-bubble">{children}</div>
    {time ? <time className="torch-chat-time">{time}</time> : null}
  </div>;
}
