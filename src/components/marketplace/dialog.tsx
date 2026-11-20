'use client';
import { Children, isValidElement, type ReactNode } from 'react';
import { FeedDialog } from '@/components/feed/feed-dialog';
export function MarketDialog({title,children,onClose,compact=false,busy=false}:{title:string;children:ReactNode;onClose:()=>void;compact?:boolean;busy?:boolean}) {
 const nodes=Children.toArray(children),footer=nodes.find(node=>isValidElement(node)&&node.type==='footer');
 return <FeedDialog title={title} open busy={busy} onOpenChange={open=>{if(!open)onClose();}} size={compact?'default':'wide'} bodyClassName="p-0" footer={footer?<div className="torch-market-modal-footer">{isValidElement<{children:ReactNode}>(footer)?footer.props.children:null}</div>:null}>{nodes.filter(node=>node!==footer)}</FeedDialog>;
}
