export function AdvancedFilterButton({open,count,onClick,className=""}: {open:boolean;count:number;onClick:()=>void;className?:string}) {
  return <button aria-label="Advanced filter" aria-haspopup="dialog" aria-expanded={open} className={`${className} inline-flex items-center justify-center gap-torch-6 rounded-full border-[1.5px] px-torch-14 py-torch-6 text-size-meta leading-torch-1-4 font-semibold transition duration-torch-base torch-mobile:h-torch-field-m torch-mobile:w-torch-field-m torch-mobile:rounded-torch-md torch-mobile:p-0 torch-mobile:text-size-ui ${open || count > 0 ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-[var(--torch-border-focus)] bg-white text-weldoo-slate hover:border-weldoo-indigo hover:text-weldoo-indigo"}`} onClick={onClick} type="button">
          <svg aria-hidden="true" className="h-3.5 w-3.5 torch-mobile:h-5 torch-mobile:w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 6h16M8 12h8m-5 6h2" /></svg>
          <span className="torch-mobile:hidden">Advanced filter</span>
          {count ? <span aria-label={`${count} active filters`} className="rounded-full bg-white/25 px-torch-6 text-size-badge text-white">{count}</span> : null}
        </button>;
}
