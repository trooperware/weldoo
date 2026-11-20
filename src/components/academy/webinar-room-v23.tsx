"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect} from 'react';
export function WebinarRoomV23({title,schedule,roomUrl,leaveHref,endsAt}:{title:string;schedule:string;roomUrl:string;leaveHref:string;endsAt:string|null}){
 const router=useRouter();
 useEffect(()=>{if(!endsAt)return;const end=Date.parse(endsAt);if(!Number.isFinite(end))return;const timer=setInterval(()=>{if(Date.now()>=end){clearInterval(timer);router.replace(leaveHref);}},1000);return()=>clearInterval(timer);},[endsAt,leaveHref,router]);
 return <main className="mx-auto max-w-[1128px] px-torch-16 pb-24 pt-torch-20"><section className="overflow-hidden rounded-2xl border border-weldoo-border-light bg-white"><header className="flex flex-wrap items-center justify-between gap-torch-16 border-b border-weldoo-border-light px-torch-20 py-torch-16"><div className="min-w-0"><h1 className="break-words text-lg font-bold">{title}</h1><p className="mt-torch-4 text-xs text-weldoo-muted">{schedule}</p></div><div className="flex items-center gap-torch-16"><span className="text-xs font-bold text-red-600">● LIVE</span><Link href={leaveHref} className="inline-flex min-h-11 items-center rounded-xl border border-red-200 px-torch-16 text-sm font-bold text-red-600">Leave</Link></div></header><iframe src={roomUrl} title={`Webinar: ${title}`} allow="camera; microphone; fullscreen; display-capture; autoplay" allowFullScreen referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-downloads" className="h-[70dvh] min-h-[320px] w-full border-0"/></section></main>;
}
