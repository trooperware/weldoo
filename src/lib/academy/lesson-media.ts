export function safeLessonMedia(value:string,allowLocal=false){
 if(value.startsWith('/')&&!value.startsWith('//')&&!/[\\\u0000-\u0020]/.test(value))return value;
 try{const url=new URL(value);if(url.username||url.password)return null;if(url.protocol==='https:'||allowLocal&&url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname))return url.href;}catch{}return null;
}
export function lessonVideoUrl(value:string,allowLocal=false){
 const safe=safeLessonMedia(value,allowLocal);if(!safe)return null;
 try{const u=new URL(safe);if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(u.hostname)){const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.pathname.startsWith('/embed/')?u.pathname.slice(7):u.searchParams.get('v');return id&&/^[\w-]{11}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}`:null;}
 if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(u.hostname)){const id=u.pathname.replace(/^\/video\//,'').replace(/^\//,'');return /^\d+$/.test(id)?`https://player.vimeo.com/video/${id}`:null;}
 }catch{}return safe;
}
