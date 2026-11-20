import type { ReactNode } from "react";
export function MessageListItem({ name, avatar, time, preview, unreadCount, selected, onSelect }: {name:string;avatar:ReactNode;time:string;preview:string;unreadCount:number;selected?:boolean;onSelect:()=>void}) {
 return <button type="button" className={`torch-message-row${selected?' selected':''}`} onClick={onSelect} aria-current={selected?'true':undefined}>
  <span className="torch-message-avatar">{avatar}</span><span className="torch-message-copy"><span className="torch-message-heading"><strong>{name}</strong><time>{time}</time></span><span className={`torch-message-preview${unreadCount?' unread':''}`}>{preview}</span></span>{unreadCount>0?<span className="torch-message-count" aria-label={`${unreadCount} unread messages`}>{unreadCount>9?'9+':unreadCount}</span>:null}
 </button>;
}
