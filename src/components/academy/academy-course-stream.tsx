"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import {AcademyCard} from '@/components/academy/academy-card';
import {getAcademyHref,type AcademyFilters,type AcademyItem} from '@/lib/academy/queries';
import {ACADEMY_PAGE_SIZE} from '@/lib/academy/discovery';
export function AcademyCourseStream({initialItems,totalCount,filters,initialPage}:{initialItems:AcademyItem[];totalCount:number;filters:AcademyFilters;initialPage:number}){
 const [items,setItems]=useState(initialItems),[page,setPage]=useState(initialPage),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const lock=useRef(false),sentinel=useRef<HTMLDivElement>(null),controller=useRef<AbortController|null>(null);
 const hasMore=page*ACADEMY_PAGE_SIZE<totalCount;
 const more=useCallback(async()=>{if(lock.current||!hasMore)return;lock.current=true;setLoading(true);setError('');const abort=new AbortController();controller.current=abort;
 try{const response=await fetch('/api/academy'+getAcademyHref({...filters,page:page+1}).slice('/academy'.length),{signal:abort.signal});if(!response.ok)throw Error('Could not load more courses. Scroll to retry.');const result=await response.json();if(!Array.isArray(result.items)||result.page!==page+1)throw Error('Could not load more courses. Scroll to retry.');if(!abort.signal.aborted){setItems(prior=>[...prior,...result.items.filter((item:AcademyItem)=>!prior.some(old=>old.id===item.id))]);setPage(result.page);}}
 catch(reason){if(!abort.signal.aborted)setError(reason instanceof Error?reason.message:'Could not load more courses.');}finally{if(!abort.signal.aborted){lock.current=false;setLoading(false);}}},[filters,page,hasMore]);
 useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{const node=sentinel.current;if(!node||!hasMore)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))void more();},{rootMargin:'200px'});observer.observe(node);return()=>observer.disconnect();},[more,hasMore]);
 useEffect(()=>{if(!error)return;function retry(){if(sentinel.current&&sentinel.current.getBoundingClientRect().top<window.innerHeight+200)void more();}window.addEventListener('scroll',retry,{passive:true});return()=>window.removeEventListener('scroll',retry);},[error,more]);
 return <><section aria-label="Academy courses" className="v23-academy-grid grid grid-cols-2 gap-torch-16 torch-wide:gap-[18px] torch-desktop:grid-cols-3">{items.map(item=><AcademyCard key={item.id} item={item} returnHref={getAcademyHref(filters)} v23/>)}</section>{hasMore?<div ref={sentinel} aria-live="polite" className="px-torch-16 py-torch-12 text-center text-xs text-weldoo-muted">{loading?'Loading courses…':error||''}</div>:null}</>;
}
