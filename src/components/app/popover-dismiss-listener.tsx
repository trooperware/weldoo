"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const POPOVER_SELECTOR = "details[data-weldoo-popover]";

function closePopover(popover: HTMLDetailsElement, restoreFocus = false) {
  if (!popover.open) return;
  const hadFocus = popover.contains(document.activeElement);
  popover.open = false;
  if (restoreFocus && hadFocus) popover.querySelector("summary")?.focus();
}

export function PopoverDismissListener() {
  const pathname = usePathname();

  useEffect(() => {
    document.querySelectorAll<HTMLDetailsElement>(POPOVER_SELECTOR).forEach((popover) => closePopover(popover));
  }, [pathname]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      document.querySelectorAll<HTMLDetailsElement>(POPOVER_SELECTOR).forEach((popover) => {
        if (!popover.open || popover.contains(target)) {
          return;
        }

        closePopover(popover);
      });
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        document.querySelectorAll<HTMLDetailsElement>(POPOVER_SELECTOR).forEach((popover) => closePopover(popover, true));
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const popover = target.closest<HTMLDetailsElement>(POPOVER_SELECTOR);
      const summary = popover?.querySelector('summary[aria-haspopup="menu"]');
      if (!popover || !summary) return;
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      if (!popover.open && (event.key === "Home" || event.key === "End")) return;

      event.preventDefault();
      popover.open = true;
      const items = [...popover.querySelectorAll<HTMLElement>('[role="menuitem"]')].filter((item) => !item.hasAttribute("disabled") && item.getClientRects().length > 0);
      if (!items.length) return;
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : event.key === "ArrowDown" ? (current + 1) % items.length : (current <= 0 ? items.length : current) - 1;
      items[next].focus();
    }

    function handleMenuClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const item = event.target.closest('a[role="menuitem"]');
      const popover = item?.closest<HTMLDetailsElement>(POPOVER_SELECTOR);
      if (popover) closePopover(popover, true);
    }

    function handleFocusIn(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      document.querySelectorAll<HTMLDetailsElement>(POPOVER_SELECTOR).forEach((popover) => {
        if (!popover.contains(target)) closePopover(popover);
      });
    }

    function handleBreakpointChange() {
      document.querySelectorAll<HTMLDetailsElement>(POPOVER_SELECTOR).forEach((popover) => closePopover(popover));
    }

    const desktopQuery = window.matchMedia("(min-width: 761px)");
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("click", handleMenuClick);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    desktopQuery.addEventListener("change", handleBreakpointChange);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("click", handleMenuClick);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
      desktopQuery.removeEventListener("change", handleBreakpointChange);
    };
  }, []);

  return null;
}
