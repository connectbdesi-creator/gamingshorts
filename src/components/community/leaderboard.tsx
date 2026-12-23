"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/community/avatar";
import { MemberLink } from "@/components/community/member-link";
import { api, errorMessage } from "@/lib/community";
import { cn } from "@/lib/utils";
import type { LeaderboardRange, LeaderboardRow } from "@/types/community";

const RANGES: { value: LeaderboardRange; label: string }[] = [
  { value: "week", label: "7 days" },
  { value: "month", label: "30 days" },
  { value: "all", label: "All time" },
];

function plural(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function Leaderboard() {
  const [range, setRange] = useState<LeaderboardRange>("week");
  const [result, setResult] = useState<{ range: LeaderboardRange; rows: LeaderboardRow[]; error?: string } | null>(null);

  useEffect(() => {
    let current = true;
    api<{ rows: LeaderboardRow[] }>(`/leaderboard?range=${range}`)
      .then(({ rows }) => current && setResult({ range, rows }))
      .catch((e) => current && setResult({ range, rows: [], error: errorMessage(e) }));
    return () => {
      current = false;
    };
  }, [range]);

  const ready = result?.range === range ? result : null;

  return (
    <section aria-labelledby="top-commenters">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="top-commenters" className="headline text-2xl text-foreground">Top commenters</h2>
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={range === r.value}
              onClick={() => setRange(r.value)}
              className={cn(
                "min-h-9 rounded-chip px-3 text-sm font-semibold transition-colors",
                range === r.value ? "bg-accent text-accent-foreground" : "text-foreground-muted hover:bg-surface-hover"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {!ready ? (
        <p className="mt-4 text-sm text-foreground-muted">Loading…</p>
      ) : ready.error || ready.rows.length === 0 ? (
        <p className="mt-4 text-sm text-foreground-muted">
          {ready.error ?? "Nobody has points yet. Comment on a story to take first place."}
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-border border-y border-border">
          {ready.rows.map((row, i) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <span className="headline w-8 shrink-0 text-2xl tabular-nums text-accent">{i + 1}</span>
              <Avatar member={row} />
              <div className="min-w-0 flex-1">
                <p className="truncate"><MemberLink member={row} /></p>
                <p className="text-xs text-foreground-subtle">
                  {row.comments} {row.comments === 1 ? "story" : "stories"} discussed{row.tips > 0 && `, ${plural(row.tips, "tip")} published`}
                </p>
              </div>
              <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">{plural(row.points, "point")}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
