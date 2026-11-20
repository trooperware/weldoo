import { EmptyState } from "@/components/ui";

type PublicProfileEmptySectionProps = {
  description: string;
  title: string;
};

export function PublicProfileEmptySection({
  description,
  title,
}: PublicProfileEmptySectionProps) {
  return (
    <section className="rounded-2xl border border-[var(--torch-border)] bg-white p-torch-20 shadow-weldoo-sm torch-wide:p-torch-24">
      <EmptyState description={description} title={title} />
    </section>
  );
}
