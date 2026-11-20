"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { FilterChip } from "./filter-chip";
type DropdownItem = { label: string; onSelect?: () => void; selected?: boolean; disabled?: boolean };
export function Dropdown({ items, label, multiple = false }: { items: DropdownItem[]; label: ReactNode; multiple?: boolean }) {
 const [open,setOpen]=useState(false);const id=useId();const root=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLDivElement>(null);const panel=useRef<HTMLDivElement>(null);
 function close(focus=false){setOpen(false);if(focus)trigger.current?.querySelector('button')?.focus();}
 useEffect(()=>{if(!open)return;function outside(event:PointerEvent){if(!root.current?.contains(event.target as Node))setOpen(false);}document.addEventListener('pointerdown',outside);panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();return()=>document.removeEventListener('pointerdown',outside);},[open]);
 return <div ref={root} className="torch-dropdown" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();close(true);}else if(open&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){const options=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);if(!options.length)return;event.preventDefault();const current=options.indexOf(document.activeElement as HTMLButtonElement);const next=event.key==='Home'?0:event.key==='End'?options.length-1:(current+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options[next]?.focus();}}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setOpen(false);}}>
  <div ref={trigger}><FilterChip aria-haspopup="menu" aria-expanded={open} aria-controls={open?id:undefined} active={items.some(item=>item.selected)} onClick={()=>setOpen(!open)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);}}}>{label}</FilterChip></div>
  {open?<div id={id} ref={panel} className="torch-dropdown-panel" role="menu">{items.map(item=><button type="button" key={item.label} role={item.selected===undefined?'menuitem':multiple?'menuitemcheckbox':'menuitemradio'} aria-checked={item.selected} disabled={item.disabled} className={item.selected?'selected':undefined} onClick={()=>{item.onSelect?.();if(!multiple)close(true);}}>{item.selected!==undefined?<span className="torch-dropdown-check" aria-hidden="true">{item.selected?'✓':''}</span>:null}{item.label}</button>)}</div>:null}
 </div>;
}
