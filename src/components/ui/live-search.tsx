"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SearchField } from "./search-field";

export function LiveSearch({ label, placeholder, className = "", clearSelection }: { label: string; placeholder: string; className?: string; clearSelection?: string }) {
  const pathname = usePathname(), router = useRouter(), params = useSearchParams();
  const current = params.get('q') ?? '';
  const [value, setValue] = useState(current);
  const input = useRef<HTMLInputElement>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestParams = useRef(params);
  useEffect(() => { latestParams.current = params; }, [params]);
  useEffect(() => { if (document.activeElement !== input.current) {
    setValue(current);
  } }, [current]);
  useEffect(() => { const back = () => { if(timer.current)clearTimeout(timer.current);setValue(new URLSearchParams(location.search).get('q') ?? ''); }; window.addEventListener('popstate',back); return () => { if(timer.current)clearTimeout(timer.current);window.removeEventListener('popstate',back); }; }, []);
  function navigate(next: string) { const query = new URLSearchParams(latestParams.current.toString());if(next.trim())query.set('q',next.trim());else query.delete('q');query.delete('page');if(clearSelection)query.delete(clearSelection);router.replace(`${pathname}${query.size?'?'+query:''}`,{scroll:false}); }
  return <form className={className} role="search" onSubmit={event=>{event.preventDefault();if(timer.current)clearTimeout(timer.current);navigate(value);}}><SearchField ref={input} aria-label={label} placeholder={placeholder} value={value} maxLength={120} onChange={event=>{const next=event.target.value;setValue(next);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>navigate(next),300);}}/></form>;
}
