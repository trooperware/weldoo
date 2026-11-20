import type { ReactNode } from "react";
export function NotificationItemContents({avatar,title,body,time,unread}:{avatar:ReactNode;title:string;body?:string|null;time:string;unread:boolean}) {
 return <><span className="torch-notification-avatar">{avatar}</span><span className="torch-notification-copy"><span><strong>{title}</strong>{body?' '+body:null}</span><time>{time}</time></span>{unread?<span className="torch-notification-dot" aria-label="Unread"/>:null}</>;
}
