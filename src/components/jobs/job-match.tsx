import type {JobMatch} from '@/lib/jobs/matching';

const colors={
  'Excellent Match':'torch-job-match-excellent',
  'Strong Match':'torch-job-match-strong',
  'Good Match':'torch-job-match-good',
  'Low Match':'torch-job-match-low',
  'Can’t evaluate':'torch-job-match-unknown',
};
const highlights:Partial<Record<JobMatch['level'],{text:string;color:string}>>={
  'Excellent Match':{text:'Your profile is a top match for this role',color:'#15803d'},
  'Strong Match':{text:'You’re among the top candidates for this role',color:'#16a34a'},
};
/** List rows only point out the best matches, as in prototype v29. */
export function JobMatchHighlight({match}:{match?:JobMatch}){
  const highlight=match&&highlights[match.level];
  if(!highlight)return null;
  return <p className="mt-torch-4 flex items-center gap-torch-4 text-[12px] font-semibold" style={{color:highlight.color}}>
    <svg aria-hidden="true" className="shrink-0" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>{highlight.text}
  </p>;
}
export function JobMatchIndicator({match}:{match?:JobMatch}){
  if(!match)return null;
  return <details className="v29-match"><summary aria-label={`Your match: ${match.total}%, ${match.level}. Show breakdown`} className={'torch-job-match '+colors[match.level]}>{match.level}<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg></summary>
    <div className="v29-match-breakdown"><p className="mb-torch-12">Your Match: {match.total}%</p><ul><li>Role &amp; Skills (60%): {match.skills}/60</li><li>Experience (25%): {match.experience}/25</li><li>Languages (15%): {match.languages}/15</li></ul></div></details>;
}
