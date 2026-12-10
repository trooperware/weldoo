'use client';
import {createContext,useContext,useRef,useState,type AnchorHTMLAttributes,type SyntheticEvent,type ReactNode} from 'react';
import {FeedDialog} from '@/components/feed/feed-dialog';
import {Button} from '@/components/ui/button';

const copy = {
  default:['Unlock this feature','This feature is available on the Professional plan. Upgrade to get full access to everything Weldoo has to offer.'],
  messages:['Messaging is a Premium feature','Connect and message welding professionals directly. Upgrade to Premium to unlock your inbox.'],
  message:['Send a direct message','Direct messaging is available on the Professional plan. Upgrade to chat privately with other professionals.'],
  post:['Share with the community','Publishing posts requires a Professional account. Upgrade to share your knowledge and experience.'],
  comment:['Join the conversation','Comments and reactions are available on the Professional plan. Upgrade to engage with the welding community.'],
  connect:['Connect with professionals','Building your network requires a Professional account. Upgrade to send connection requests and grow your contacts.'],
  apply:['Apply to this job','Job applications are available on the Professional plan. Upgrade to start applying and get priority visibility with recruiters.'],
  event:['Register for this event','Event registration is available on the Professional plan. Upgrade to attend workshops, webinars, and industry events.'],
  course:['Access this course','Academy courses are available on the Professional plan. Upgrade to unlock the full course library and advance your skills.'],
  marketplace:['Contact the seller','Contacting suppliers and requesting product information requires a Professional account. Upgrade to connect with the industry marketplace.'],
} as const;
type Action=keyof typeof copy;
const FreeContext=createContext(false);
export function useFreemium(){return useContext(FreeContext);}

export function FreemiumProvider({active,children}:{active:boolean;children:ReactNode}){
  const [dialog,setDialog]=useState<{title:string;body:string}|null>(null);
  const sequence=useRef(0);
  function close(){sequence.current++;setDialog(null);}
  function intercept(event:SyntheticEvent){
    if(!active||!(event.target instanceof Element))return;
    const control=event.target.closest<HTMLElement>('[data-premium],a[href^="/messages?recipient="]');
    if(!control)return;
    const action=control.dataset.premium??'message';
    event.preventDefault();event.stopPropagation();
    const version=++sequence.current;
    if(action==='accept'){
      const title=control.dataset.inviter+' wants to connect with you';
      const tail='Upgrade to Premium to accept them and start building your network.';
      const show=(count?:number)=>setDialog({title,body:count===undefined?tail:`You have ${count} pending invitation${count===1?'':'s'}. ${tail}`});
      const initial=control.dataset.pending;
      show(initial===undefined?undefined:Number(initial));
      void fetch('/api/network/invitations?tab=received&page=1',{cache:'no-store'}).then(async response=>{
        if(!response.ok)return;
        const data=await response.json();
        if(version===sequence.current&&Number.isSafeInteger(data.totalCount)&&data.totalCount>=0)show(data.totalCount);
      }).catch(()=>{});
    }else{
      const [title,body]=copy[action as Action]??copy.default;
      setDialog({title,body});
    }
  }
  return <FreeContext.Provider value={active}>{active?<div className="contents" onClickCapture={intercept} onSubmitCapture={intercept}>{children}</div>:children}
    {active&&<FeedDialog className="premium-dialog" open={dialog!==null} size="compact" title={dialog?.title??''} onOpenChange={close}
      header={<><button type="button" className="premium-close" aria-label="Close modal" onClick={close}>×</button>
        <span aria-hidden="true" className="premium-star">★</span><span className="premium-badge">Professional</span>
        <p aria-hidden="true" className="premium-title">{dialog?.title}</p><p className="premium-description">{dialog?.body}</p></>}
      bodyClassName="premium-body" footer={<button className="premium-cta" type="button" onClick={close}>Go Premium</button>}>
      <ul className="premium-perks">{['Apply to job listings','Connect with professionals','Comment, react & post','Direct messages'].map(perk=><li key={perk}><span aria-hidden="true">✓</span> {perk}</li>)}</ul>
    </FeedDialog>}
  </FreeContext.Provider>;
}

export function FreemiumBanner(){
  return useFreemium()?<aside className="flex items-center justify-center gap-torch-12 bg-weldoo-indigo px-torch-16 py-torch-8 text-size-meta text-white"><span>Freemium</span><button type="button" className="font-bold underline" data-premium="default">Go Premium</button></aside>:null;
}
export function PremiumFeature({action='messages'}:{action?:'messages'|'course'}){
  const [title,description]=copy[action];
  return <section className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-torch-12 px-torch-24 text-center">
    {action==='messages'&&<span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-weldoo-bg-strong text-weldoo-indigo"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span>}
    <h1 className="text-size-section-title font-bold">{title}</h1><p className="max-w-xs text-size-ui text-weldoo-muted">{description}</p><Button data-premium={action}>Go Premium</Button>
  </section>;
}

export function FreemiumAlternative({free,children}:{free:ReactNode;children:ReactNode}){
  return useFreemium()?free:children;
}

export function PremiumLink({action,children,...props}:AnchorHTMLAttributes<HTMLAnchorElement> & {action:Action}){
  return useFreemium()?<button type="button" className={props.className} data-premium={action}>{children}</button>:<a {...props}>{children}</a>;
}
