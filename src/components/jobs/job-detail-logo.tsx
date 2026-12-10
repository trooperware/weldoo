import { PublicImage } from "@/components/ui/public-image";

/** Freemium members see a neutral mark instead of the employer. */
export function HiddenEmployerIcon() {
  return <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>;
}

export function JobDetailLogo({ name, src, hidden = false }: { name: string; src?: string | null; hidden?: boolean }) {
  return (
    <div aria-hidden="true" className="job-detail-logo flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-torch-md border border-weldoo-border-light bg-white text-size-section-title font-extrabold text-weldoo-indigo data-[hidden]:bg-weldoo-bg-strong data-[hidden]:text-weldoo-muted" data-hidden={hidden || undefined}>
      {hidden ? <HiddenEmployerIcon/> : src
        ? <PublicImage src={src} alt="" width={44} height={44} sizes="44px" className="size-11 rounded-torch-sm object-contain"/>
        : name.trim().slice(0, 1).toUpperCase()}
    </div>
  );
}
