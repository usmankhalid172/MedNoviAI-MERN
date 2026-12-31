import { Stethoscope } from "lucide-react";

export default function Loading() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-surface-soft px-6"
      role="status"
      aria-label="Loading MedNoviAI"
    >
      <span className="flex size-12 animate-pulse items-center justify-center rounded-2xl bg-brand-primary text-white">
        <Stethoscope className="size-6" />
      </span>
      <p className="text-sm font-medium text-brand-ink">Loading MedNoviAI…</p>
      <div className="w-full max-w-sm space-y-2" aria-hidden>
        <div className="h-3 animate-pulse rounded bg-text-on-dark-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-text-on-dark-muted" />
      </div>
    </div>
  );
}
