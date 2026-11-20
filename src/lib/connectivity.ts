/** Subscribe without polling or persisting any account data. Injectable sources keep tests offline. */
export function subscribeConnectivity(onChange:(offline:boolean)=>void,source:EventTarget=window,isOnline:()=>boolean=()=>navigator.onLine){
 const update=()=>onChange(!isOnline());
 update();source.addEventListener('offline',update);source.addEventListener('online',update);
 return()=>{source.removeEventListener('offline',update);source.removeEventListener('online',update);};
}
