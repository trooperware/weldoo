"use client";
import { useEffect, useState } from "react";

/** A short first page must not trigger another fetch just because it fits on screen. */
export function usePaginationIntent() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const activate = () => setReady(true);
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable=true]")) return;
      if (["ArrowDown", "PageDown", "End", " "].includes(event.key)) activate();
    };
    if (window.scrollY > 0) activate();
    window.addEventListener("scroll", activate, { passive: true, once: true });
    window.addEventListener("wheel", activate, { passive: true, once: true });
    window.addEventListener("touchmove", activate, { passive: true, once: true });
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("scroll", activate);
      window.removeEventListener("wheel", activate);
      window.removeEventListener("touchmove", activate);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return ready;
}
