"use client";
import type { ReactNode } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "./button";
export function ActionSheet({ title, open, onClose, actions }: { title: string; open: boolean; onClose: () => void; actions: { label: string; icon?: ReactNode; destructive?: boolean; disabled?: boolean; onSelect: () => void }[] }) {
  return <FeedDialog title={title} open={open} onOpenChange={value => { if (!value) onClose(); }} mobileMode="action" bodyClassName="torch-action-list" footer={<Button size="lg" variant="secondary" className="w-full" onClick={onClose}>Cancel</Button>}>
    {actions.map(action => <button key={action.label} type="button" disabled={action.disabled} className={action.destructive ? "destructive" : undefined} onClick={() => { onClose(); action.onSelect(); }}>{action.icon}{action.label}</button>)}
  </FeedDialog>;
}
