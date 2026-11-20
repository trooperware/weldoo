import { LoadingState } from './loading-state';
export type LoadingSection = 'feed' | 'network' | 'jobs' | 'events' | 'marketplace' | 'academy' | 'messages';
export function SectionLoading({ section }: { section: LoadingSection }) {
  const feed = section === 'feed';
  const catalog = ['events', 'marketplace', 'academy'].includes(section);
  return <main aria-label={`Loading ${section}`} aria-busy="true" className={`torch-page-grid ${feed ? 'three-columns' : ''}`}>
    <aside className="hidden torch-desktop:block rounded-weldoo-md bg-white border border-weldoo-border-light"><LoadingState label="Loading filters and profile"/><LoadingState label="Loading options"/></aside>
    <section className="min-w-0 flex flex-col gap-torch-16">
      <div className="rounded-weldoo-md bg-white border border-weldoo-border-light"><LoadingState label={section === 'messages' ? 'Loading conversations' : 'Loading section controls'}/></div>
      <div className={`grid gap-torch-16 ${catalog ? 'torch-wide:grid-cols-2' : ''}`}>
        {Array.from({length:feed ? 3 : 4},(_,i)=><div key={i} className="rounded-weldoo-md bg-white border border-weldoo-border-light"><LoadingState label={section === 'messages' ? 'Loading message' : 'Loading results'}/>{catalog || feed ? <LoadingState label="Loading content"/> : null}</div>)}
      </div>
    </section>
    {feed ? <aside className="hidden torch-desktop:block rounded-weldoo-md bg-white border border-weldoo-border-light"><LoadingState label="Loading community widget"/></aside> : null}
  </main>;
}
