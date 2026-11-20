"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Mount with a new key for each confirmation. Errors belong in persistent banners. */
export function Toast({ message, success = false }: { message: string; success?: boolean }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { const frame = requestAnimationFrame(() => setVisible(true)); const timer = window.setTimeout(() => setVisible(false), 3000); return () => { cancelAnimationFrame(frame); clearTimeout(timer); }; }, []);
  return visible ? createPortal(<div role="status" className={`torch-toast ${success ? "success" : ""}`}>{message.replace(/[.!]$/, "")}</div>, document.body) : null;
}
