export function webinarPhase(start:string|null,end:string|null,now:number){
 const begins=start?Date.parse(start):NaN,ends=end?Date.parse(end):NaN;
 if(!Number.isFinite(begins))return 'undated';
 if(now<begins)return 'upcoming';
 if(Number.isFinite(ends)&&now>=ends)return 'ended';
 return 'live';
}
export function webinarCountdown(start:string|null,now:number){
 const target=start?Date.parse(start):NaN;if(!Number.isFinite(target))return '--:--:--';
 const seconds=Math.max(0,Math.ceil((target-now)/1000));
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
}
export function webinarRoomUrl(value:string|null|undefined,allowLocal=false){
 if(!value)return null;
 try{const url=new URL(value);if(url.username||url.password)return null;if(url.protocol==='https:')return url.href;if(allowLocal&&url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))return url.href;return null;}catch{return null;}
}
