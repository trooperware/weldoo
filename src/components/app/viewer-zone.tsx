'use client';
import {createContext,useContext,useEffect,useSyncExternalStore} from 'react';
import {useRouter} from 'next/navigation';
import {zoneCookie} from '@/lib/time/local';

const ZoneContext=createContext('UTC');
export function useViewerZone(){return useContext(ZoneContext);}
function watchZone(refresh:()=>void){window.addEventListener('focus',refresh);return ()=>window.removeEventListener('focus',refresh);}
const browserZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
export function ViewerZone({zone,children}:{zone:string;children:React.ReactNode}){
  const router=useRouter();
  const localZone=useSyncExternalStore(watchZone,browserZone,()=>zone);
  useEffect(()=>{
    function sync(){
      const local=Intl.DateTimeFormat().resolvedOptions().timeZone;
      if(!local||zone===local)return;
      document.cookie=zoneCookie+'='+local+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
      if(document.cookie.split('; ').includes(zoneCookie+'='+local))router.refresh();
    }
    sync();window.addEventListener('focus',sync);
    return ()=>window.removeEventListener('focus',sync);
  },[router,zone]);
  return <ZoneContext.Provider value={localZone}>{children}</ZoneContext.Provider>;
}
