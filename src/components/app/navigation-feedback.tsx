import { SectionLoading, type LoadingSection } from '@/components/ui/section-loading';

const sections: LoadingSection[] = ['feed','network','events','jobs','academy','marketplace','messages'];
/** Static server-rendered placeholders: first input does not mount a React subtree. */
export function NavigationFeedback() {
  return <div id="navigation-feedback" hidden style={{contain:"strict"}} aria-label="Loading destination" role="status" className="pointer-events-none fixed inset-x-0 bottom-[var(--layout-mobile-nav-height)] torch-wide:bottom-0 top-[var(--layout-shell-header-height)] z-10 overflow-auto bg-weldoo-bg">
    {sections.map(section => <div key={section} data-feedback-section={section} hidden><SectionLoading section={section}/></div>)}
  </div>;
}
