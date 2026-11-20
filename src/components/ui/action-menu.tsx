"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
const subscribe = () => () => {};
/** Children stay mounted when the menu closes, so edit/report dialogs retain their state. */
export function ActionMenu({ children, label, title }: { children: ReactNode; label: string; title: string }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null), dialog = useRef<HTMLDialogElement>(null), drag = useRef<number | null>(null);
  const titleId = useId();
  useEffect(() => {
    const panel = dialog.current;
    if (!mounted || !panel || !open) return;
    const previous = document.body.style.overflow;
    const triggerButton = trigger.current;
    const rect = triggerButton?.getBoundingClientRect();
    if (rect) { panel.style.setProperty('--menu-left', `${Math.max(16, Math.min(rect.right - 200, innerWidth - 216))}px`); panel.style.setProperty('--menu-top', `${Math.min(rect.bottom + 8, Math.max(16, innerHeight - 260))}px`); }
    document.body.style.overflow = 'hidden'; panel.showModal();
    panel.querySelector<HTMLElement>('[role=menuitem]:not(:disabled)')?.focus();
    return () => { panel.close(); document.body.style.overflow = previous; triggerButton?.focus({preventScroll:true}); };
  }, [mounted, open]);
  function close() { setOpen(false); }
  return <>
    <button ref={trigger} id={`${titleId}-trigger`} type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={open} className="torch-icon-button" onClick={() => setOpen(true)}><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>
    {mounted ? createPortal(<dialog ref={dialog} data-return-focus={`${titleId}-trigger`} aria-labelledby={titleId} className="torch-action-menu" onCancel={event => {event.preventDefault();close();}} onClick={event => { const r=event.currentTarget.getBoundingClientRect(); if(event.target===event.currentTarget&&(event.clientY<r.top||event.clientY>r.bottom||event.clientX<r.left||event.clientX>r.right))close(); }}>
      <div className="torch-sheet-grip" aria-hidden="true" onPointerDown={event=>{drag.current=event.clientY;event.currentTarget.setPointerCapture(event.pointerId);}} onPointerUp={event=>{if(drag.current!==null&&event.clientY-drag.current>110)close();drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}><span/></div>
      <h2 id={titleId}>{title}</h2><div className="torch-action-menu-items" onClick={event=>{if(event.target instanceof Element&&event.target.closest('[data-close-action-menu]'))close();}}>{children}</div>
      <button className="torch-action-menu-cancel torch-button torch-button-secondary torch-button-lg" type="button" onClick={close}>Cancel</button>
    </dialog>,document.body) : null}
  </>;
}
