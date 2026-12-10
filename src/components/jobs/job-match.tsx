import type {JobMatch} from '@/lib/jobs/matching';

const colors={
  'Excellent Match':'torch-job-match-excellent',
  'Strong Match':'torch-job-match-strong',
  'Good Match':'torch-job-match-good',
  'Low Match':'torch-job-match-low',
  'Can’t evaluate':'torch-job-match-unknown',
};
export function JobMatchIndicator({match,detail=false}:{match?:JobMatch;detail?:boolean}){
  if(!match)return null;
  const badge=<span className={'torch-job-match '+colors[match.level]}>{match.total}% · {match.level}</span>;
  if(!detail)return badge;
  return <details className="mb-torch-12 text-size-meta"><summary aria-label={`Your match: ${match.total}%, ${match.level}. Show breakdown`} className="w-fit cursor-pointer">{badge}</summary>
    <ul className="mt-torch-8 space-y-torch-4 text-weldoo-slate"><li>Role &amp; skills · {match.skills}/60</li><li>Experience · {match.experience}/25</li><li>Languages · {match.languages}/15</li></ul></details>;
}
