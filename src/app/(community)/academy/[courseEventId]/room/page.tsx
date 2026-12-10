import {requestZone} from '@/lib/time/request-zone';
import {currentFreemium} from "@/lib/plans/freemium";
import {PremiumFeature} from "@/components/plans/freemium";
import {notFound,redirect} from 'next/navigation';
import {WebinarRoomV23} from '@/components/academy/webinar-room-v23';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {readAcademyDetail,courseSchedule} from '@/lib/academy/detail';
import {academyDetailNavigation,academyDetailHref} from '@/lib/academy/navigation';
import {webinarPhase,webinarRoomUrl} from '@/lib/academy/webinar';
import {getAppShellIdentity} from '@/lib/auth/session';
export default async function WebinarRoomPage({params,searchParams}:{params:Promise<{courseEventId:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 if(!academyCatalogEnabled())notFound();
 const {courseEventId}=await params,auth=await getAppShellIdentity();
 const navigation=academyDetailNavigation((await searchParams).returnTo,auth?.publicProfileHref);
 const leaveHref=academyDetailHref(courseEventId,navigation.href,auth?.publicProfileHref);
 if(!auth)redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(`/academy/${courseEventId}/room?returnTo=${encodeURIComponent(navigation.href)}`)}`);
 if(await currentFreemium())return <PremiumFeature action="course"/>;
 if(auth.status!=='active'||!auth.onboardingCompleted||!['professional','company','training_provider'].includes(auth.profileType??''))redirect(leaveHref);
 const item=await readAcademyDetail(courseEventId);if(!item||item.type!=='webinar')notFound();
 // eslint-disable-next-line react-hooks/purity -- The server checks the live window at request time before exposing the room.
 const phase=webinarPhase(item.starts_at,item.ends_at,Date.now());
 const room=webinarRoomUrl(item.online_url,process.env.NODE_ENV==='development');
 if(phase!=='live'||!room)redirect(leaveHref);
 const schedule=courseSchedule(item.starts_at,item.ends_at,await requestZone());
 return <><WebinarRoomV23 title={item.title} schedule={[schedule.date,schedule.time].filter(Boolean).join(' · ')} roomUrl={room} leaveHref={leaveHref} endsAt={item.ends_at}/></>;
}
