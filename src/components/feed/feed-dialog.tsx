"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

type FeedDialogProps = {
  className?: string;
  children: ReactNode;
  description?: string;
  footer?: ReactNode;
  busy?: boolean;
  size?: "default" | "wide" | "compact" | "medium" | "applicants";
  header?: ReactNode;
  mobileMode?: "sheet" | "detail" | "action";
  bodyClassName?: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
};

const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function FeedDialog({ className="", children, description, footer, busy = false, size = "default", bodyClassName = "px-torch-24 py-torch-20", onOpenChange, open, title, header, mobileMode = "sheet" }: FeedDialogProps) {
  const mounted = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<number | null>(null);

  useEffect(() => {
    if (!open || !mounted) return;
    const dialog = dialogRef.current;
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Opening the modal dismisses its options menu, so return to its summary.
    const menuTriggerId = origin?.closest("dialog[data-return-focus]")?.getAttribute("data-return-focus");
    const returnTarget = (menuTriggerId ? document.getElementById(menuTriggerId) : null) ?? origin?.closest("details")?.querySelector("summary") ?? origin;
    const parentDialog = origin?.closest("dialog");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    const frame = window.requestAnimationFrame(() => {
      const firstField = dialog?.querySelector<HTMLElement>("textarea, select, input:not([type=hidden]):not([type=file])");
      (firstField ?? dialog?.querySelector("button"))?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (returnTarget?.isConnected) returnTarget.focus();
      else if (parentDialog?.open) parentDialog.querySelector<HTMLElement>("textarea, select, button:not(:disabled)")?.focus();
    };
  }, [open, mounted]);

  if (!open || !mounted) return null;

  return createPortal(
    <dialog
      aria-busy={busy}
      aria-describedby={description ? descriptionId : undefined}
      aria-labelledby={titleId}
      className={`torch-responsive-dialog torch-dialog-${mobileMode} torch-dialog-size-${size} ${className}`}
      onCancel={(event) => { event.preventDefault(); if (!busy) onOpenChange(false); }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== "Tab") return;
        const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled):not([type=hidden]), textarea:not(:disabled), select:not(:disabled), a[href], iframe[title]')]
          .filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!first) { event.preventDefault(); return; }
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}
      onMouseDown={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) {
          event.preventDefault();
          if (!busy) onOpenChange(false);
        }
      }}
      ref={dialogRef}
    >
      <div className="torch-dialog-frame">
        <div className="torch-sheet-grip" aria-hidden="true" onPointerDown={event => { if (event.button !== 0) return; dragStart.current = event.clientY; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerUp={event => { if (dragStart.current !== null && event.clientY - dragStart.current > 110 && !busy) onOpenChange(false); dragStart.current = null; }} onPointerCancel={() => { dragStart.current = null; }}><span/></div>
        {header ? <header className="px-torch-24 pb-torch-16 pt-torch-24"><h2 className="sr-only" id={titleId}>{title}</h2>{header}</header> : <header className="flex shrink-0 items-start justify-between gap-torch-16 border-b border-weldoo-border-light px-torch-24 pb-torch-16 pt-torch-20">
          <div className="min-w-0">
            <h2 className="text-[17.6px] font-bold" id={titleId}>{title}</h2>
            {description ? <p className="mt-torch-4 text-size-meta leading-torch-1-4 text-weldoo-slate" id={descriptionId}>{description}</p> : null}
          </div>
          <button aria-label="Close modal" className="flex h-8 w-8 torch-mobile:h-torch-touch torch-mobile:w-torch-touch shrink-0 items-center justify-center rounded-full bg-weldoo-bg text-size-section-title text-weldoo-muted hover:bg-weldoo-bg-strong" disabled={busy} onClick={() => onOpenChange(false)} type="button">&times;</button>
        </header>}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>{children}</div>
        {footer ? <footer className={size === "compact" ? "flex shrink-0 justify-end gap-torch-10 px-torch-24 pb-torch-24 pt-torch-16" : "flex shrink-0 justify-end gap-torch-10 border-t border-weldoo-border-light px-torch-24 py-torch-16"}>{footer}</footer> : null}
      </div>
    </dialog>,
    document.body,
  );
}
