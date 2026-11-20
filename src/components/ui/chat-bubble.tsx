import type { ReactNode } from "react";

/** Rendering only: delivery, grouping and timestamps remain owned by the inbox. */
export function ChatBubble({ children, outgoing = false, time }: { children: ReactNode; outgoing?: boolean; time?: string }) {
  return <div className={`torch-chat-message ${outgoing ? "outgoing" : "incoming"}`}>
    <div className="torch-chat-bubble">{children}</div>
    {time ? <time className="torch-chat-time">{time}</time> : null}
  </div>;
}
