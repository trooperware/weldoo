"use client";
import { useId, useRef, useState, type ReactNode } from "react";

type TabItem = { content: ReactNode; id: string; label: string };
export function Tabs({ defaultValue, items }: { defaultValue?: string; items: TabItem[] }) {
 const [active,setActive]=useState(defaultValue??items[0]?.id); const prefix=useId(); const buttons=useRef<(HTMLButtonElement|null)[]>([]);
 const selected=items.some(item=>item.id===active)?active:items[0]?.id;
 return <div><div className="torch-profile-tabs" role="tablist" aria-label="Profile sections">{items.map((item,index)=><button ref={el=>{buttons.current[index]=el;}} id={`${prefix}-tab-${item.id}`} aria-controls={`${prefix}-panel-${item.id}`} aria-selected={item.id===selected} tabIndex={item.id===selected?0:-1} key={item.id} type="button" role="tab" onClick={()=>setActive(item.id)} onKeyDown={event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%items.length;else if(event.key==='ArrowLeft')next=(index-1+items.length)%items.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=items.length-1;else return;event.preventDefault();setActive(items[next].id);buttons.current[next]?.focus();}}>{item.label}</button>)}</div>{items.map(item=><div className="torch-tab-panel" key={item.id} id={`${prefix}-panel-${item.id}`} role="tabpanel" aria-labelledby={`${prefix}-tab-${item.id}`} hidden={item.id!==selected} tabIndex={0}>{item.id===selected?item.content:null}</div>)}</div>;
}
