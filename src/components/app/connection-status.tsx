'use client';
import {useEffect,useRef,useState} from 'react';
import {subscribeConnectivity} from '@/lib/connectivity';
import {Toast} from '@/components/ui/toast';
/** Connectivity events only. A failed request remains the caller's error; no writes are queued. */
export function ConnectionStatus(){
 const [offline,setOffline]=useState(false),[reconnected,setReconnected]=useState(0),wasOffline=useRef(false);
 useEffect(()=>{
  return subscribeConnectivity(next=>{if(wasOffline.current&&!next)setReconnected(value=>value+1);wasOffline.current=next;setOffline(next);});
 },[]);
 return <>{offline?<div className="torch-offline-banner" role="status"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m2 2 20 20M8 16a6 6 0 0 1 5-1M5 12a11 11 0 0 1 4-2m5 0a11 11 0 0 1 5 2M2 8a16 16 0 0 1 3-2m5-2a16 16 0 0 1 12 4M12 20h.01"/></svg><span>You’re offline. Reconnect before saving your changes.</span></div>:reconnected?<Toast key={reconnected} message="Back online"/>:null}</>;
}
