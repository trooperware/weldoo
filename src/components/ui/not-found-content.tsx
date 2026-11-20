import Link from 'next/link';
export function NotFoundContent({kind='page',href='/',label='Back to Home'}:{kind?:string;href?:string;label?:string}) {
 return <main className="mx-auto max-w-[600px] px-torch-24 pb-24 pt-[96px] text-center"><p aria-hidden="true" className="text-[64px] font-extrabold leading-none text-torch-indigo">404</p><h1 className="mt-torch-20 text-size-section-title font-bold">This {kind} is no longer available</h1><p className="mt-torch-12 text-size-body leading-torch-1-6 text-torch-muted">It may have been removed, or the link is incomplete.</p><Link href={href} className="torch-button torch-button-ghost torch-button-md mt-torch-24">{label}</Link></main>;
}
