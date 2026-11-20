"use client";
import type { ReactNode } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "./button";

/** Values remain controlled by the screen; selecting an option updates results live. */
export function FilterSheet({ title, children, open, onClose, reset, resultCount, pending = false }: { title: string; children: ReactNode; open: boolean; onClose: () => void; reset?: ReactNode; resultCount?: number; pending?: boolean }) {
  return <FeedDialog open={open} onOpenChange={value => { if (!value) onClose(); }} title={title} bodyClassName="torch-filter-sheet-body"
    header={<div className="torch-filter-sheet-heading"><p className="torch-filter-sheet-title">{title}</p>{reset}</div>}
    footer={<Button className="w-full" size="lg" onClick={onClose}>{pending ? "Updating results…" : resultCount === undefined ? "Show results" : `Show ${resultCount} ${resultCount === 1 ? "result" : "results"}`}</Button>}>
    {children}
  </FeedDialog>;
}
