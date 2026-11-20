"use client";

import type { ReactNode } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "./button";

type ModalProps = {
  children: ReactNode;
  description?: string;
  footer?: ReactNode | null;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
};

/** Share the native dialog's focus containment, Escape and restoration behavior. */
export function Modal({ children, description, footer, onOpenChange, open, title }: ModalProps) {
  return <FeedDialog open={open} onOpenChange={onOpenChange} title={title} description={description}
    footer={footer === null ? undefined : footer ?? <><Button onClick={() => onOpenChange(false)} variant="ghost">Cancel</Button><Button onClick={() => onOpenChange(false)}>Confirm</Button></>}>
    {children}
  </FeedDialog>;
}
