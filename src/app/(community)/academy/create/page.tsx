import {notFound,redirect} from 'next/navigation';
import {CourseCreateV23} from '@/components/academy/course-create-v23';
import {NetworkSidebar} from '@/components/network/network-sidebar';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {academyDetailNavigation} from '@/lib/academy/navigation';
import {getAppShellIdentity} from '@/lib/auth/session';
import {createSupabaseServerClient} from '@/lib/supabase/server';
export const metadata={title:'Create course | Weldoo'};
export default async function CreateCoursePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 if(!academyCatalogEnabled())notFound();
 const auth=await getAppShellIdentity(),params=await searchParams,navigation=academyDetailNavigation(params.returnTo,auth?.publicProfileHref);
 if(!auth)redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(`/academy/create?returnTo=${encodeURIComponent(navigation.href)}`)}`);
 if(!auth.onboardingCompleted)redirect('/onboarding');
 if(auth.status!=='active'||!['company','training_provider'].includes(auth.profileType??''))redirect('/academy');
 const client=await createSupabaseServerClient();
 const {data,error}=await client.from(auth.profileType==='company'?'companies':'training_providers').select('id,name').eq('owner_profile_id',auth.profileId).maybeSingle();
 if(error)return <><main className="mx-auto max-w-3xl p-torch-24"><h1 className="text-xl font-bold">Could not load course creation</h1><a href={`/academy/create?returnTo=${encodeURIComponent(navigation.href)}`} className="inline-flex min-h-11 items-center text-weldoo-indigo">Try again</a></main></>;
 if(!data)redirect(auth.profileType==='company'?'/company/edit':'/training-provider/edit');
 return <><main className="academy-create-layout mx-auto grid max-w-[680px] grid-cols-1 items-start gap-torch-24 px-torch-16 pb-24 pt-torch-24 torch-desktop:max-w-[1128px] torch-desktop:grid-cols-[225px_minmax(0,1fr)]"><div className="academy-create-sidebar hidden torch-desktop:block [&>aside]:flex"><NetworkSidebar avatarUrl={auth.avatarUrl} displayName={auth.displayName} email={auth.email} headline={auth.headline} isAuthenticated location={auth.location} onboardingCompleted={auth.onboardingCompleted} profileType={auth.profileType} publicProfileHref={auth.publicProfileHref}/></div><div className="academy-create-main min-w-0 max-w-[680px]"><CourseCreateV23 key={auth.profileId} viewerId={auth.profileId} organisationName={(data as {name:string}).name} returnHref={navigation.href}/></div></main></>;
}
