import type { CardSource } from "@/types/card";

/** "IGN" for a single source, "IGN, Eurogamer, Kotaku" for a merged
 * multi-outlet card. */
export function formatSourceNames(sources: CardSource[]): string {
  return sources.map((s) => s.name).join(", ");
}

/** "IGN", or "IGN + 2 more" where space is short. */
export function formatOutlets(sources: CardSource[]): string {
  return sources.length > 1 ? `${sources[0].name} + ${sources.length - 1} more` : sources[0].name;
}

export function isWithinHours(isoDate: string, hours: number, now = Date.now()): boolean {
  return now - new Date(isoDate).getTime() <= hours * 60 * 60 * 1000;
}

export function formatRelativeTime(isoDate: string, now = new Date()) {
  const then = new Date(isoDate);
  const diffMs = now.getTime() - then.getTime();
  const diffMin = Math.round(diffMs / 60_000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

/** "2026-12" to "December 2026". */
export function formatMonth(month: string): string {
  return new Date(`${month}-01`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "2026-12-23" to "December 23, 2026". */
export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
