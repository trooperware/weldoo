import type {JobMatch} from '@/lib/jobs/matching';

const colors={
  'Excellent Match':'bg-[#d8f3dc] text-[#2d6a4f]',
  'Strong Match':'bg-[#e8f5e9] text-[#356140]',
  'Good Match':'bg-[#e0f4f8] text-[#246574]',
  'Low Match':'bg-[#fde8df] text-[#994317]',
  'Can’t evaluate':'bg-[#f0f0f5] text-[#5a5a7a]',
};
export function JobMatchIndicator({match,detail=false}:{match?:JobMatch;detail?:boolean}){
  if(!match)return null;
  const badge=<span className={'inline-flex rounded-full px-torch-10 py-torch-4 text-size-caption font-bold '+colors[match.level]}>{match.total}% · {match.level}</span>;
  if(!detail)return badge;
  return <details className="mb-torch-12 text-size-meta"><summary aria-label={`Your match: ${match.total}%, ${match.level}. Show breakdown`} className="w-fit cursor-pointer">{badge}</summary>
    <ul className="mt-torch-8 space-y-torch-4 text-weldoo-slate"><li>Role &amp; skills · {match.skills}/60</li><li>Experience · {match.experience}/25</li><li>Languages · {match.languages}/15</li></ul></details>;
}
