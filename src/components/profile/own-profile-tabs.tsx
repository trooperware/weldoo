"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { PROFILE_TABS, profileTabHref, type ProfileTabSelection } from "@/lib/profile/tabs";
function ProfileTabStrip({baseHref,selection,own,showJobs=false}:{baseHref:string;selection:ProfileTabSelection;own:boolean;showJobs?:boolean}){
 const nav=useRef<HTMLElement>(null);
 useEffect(()=>{
  const node=nav.current,active=node?.querySelector<HTMLElement>('[aria-current="page"]');if(!node||!active)return;
  const parent=node.getBoundingClientRect(),child=active.getBoundingClientRect();
  if(child.right>parent.right)node.scrollLeft+=child.right-parent.right;
  else if(child.left<parent.left)node.scrollLeft-=parent.left-child.left;
 },[selection.tab]);
 const tabs=own?PROFILE_TABS:PROFILE_TABS.filter(tab=>tab.value==='about'||tab.value==='activity'||(showJobs&&tab.value==='jobs'));
 return <nav aria-label={own?"My profile sections":"Profile sections"} className="flex min-w-0 overflow-x-auto border-t border-weldoo-border-light px-torch-16 torch-wide:px-torch-24 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" ref={nav}>
  {tabs.map(tab=><Link aria-current={selection.tab===tab.value?'page':undefined} className={"inline-flex min-h-12 shrink-0 items-center justify-center whitespace-nowrap border-b-2 px-[18px] py-torch-14 text-[14px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-weldoo-indigo "+(selection.tab===tab.value?"border-weldoo-indigo text-weldoo-indigo":"border-transparent text-weldoo-muted hover:text-weldoo-indigo")} href={profileTabHref(baseHref,{tab:tab.value,pages:{}})} key={tab.value} prefetch={false} scroll={false}>{tab.label}</Link>)}
 </nav>;
}
export function OwnProfileTabs({baseHref,selection}:{baseHref:string;selection:ProfileTabSelection}){return <ProfileTabStrip baseHref={baseHref} selection={selection} own/>;}
export function PublicProfileTabs({baseHref,selection,showJobs=false}:{baseHref:string;selection:ProfileTabSelection;showJobs?:boolean}){return <ProfileTabStrip baseHref={baseHref} selection={selection} own={false} showJobs={showJobs}/>;}
