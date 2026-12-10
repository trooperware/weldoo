import { PublicImage } from "@/components/ui/public-image";

export function JobDetailLogo({ name, src }: { name: string; src?: string | null }) {
  return (
    <div aria-hidden="true" className="job-detail-logo flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-torch-md border border-weldoo-border-light bg-white text-size-section-title font-extrabold text-weldoo-indigo">
      {src
        ? <PublicImage src={src} alt="" width={44} height={44} sizes="44px" className="size-11 rounded-torch-sm object-contain"/>
        : name.trim().slice(0, 1).toUpperCase()}
    </div>
  );
}
