import { ExternalLink } from "lucide-react";
import type { CardSource } from "@/types/card";

/** Every outlet covering the story, what each one adds, and the way to its report. */
export function Coverage({ sources }: { sources: CardSource[] }) {
  return (
    <section aria-labelledby="coverage" className="mt-6">
      <h2 id="coverage" className="headline text-xl text-foreground">
        {sources.length > 1 ? `Covered by ${sources.length} outlets` : "Read the full report"}
      </h2>
      <ul className="mt-3 flex flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {sources.map((source) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-14 items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-hover"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-foreground group-hover:text-accent">{source.name}</span>
                {source.note && <span className="mt-0.5 block text-sm text-foreground-muted">{source.note}</span>}
              </span>
              <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-accent">
                Read
                <ExternalLink aria-hidden className="size-4" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
