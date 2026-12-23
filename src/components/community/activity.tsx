"use client";

import { useEffect, useState } from "react";
import { CommentList } from "@/components/community/comment-list";
import { api, errorMessage, useSession } from "@/lib/community";
import { cn } from "@/lib/utils";
import type { CommentPreview } from "@/types/community";

export function Activity() {
  const { me } = useSession();
  const [following, setFollowing] = useState(false);
  const [result, setResult] = useState<{ following: boolean; comments: CommentPreview[]; error?: string } | null>(null);

  useEffect(() => {
    let current = true;
    api<{ comments: CommentPreview[] }>(following ? "/activity/following" : "/activity")
      .then(({ comments }) => current && setResult({ following, comments }))
      .catch((e) => current && setResult({ following, comments: [], error: errorMessage(e) }));
    return () => {
      current = false;
    };
  }, [following]);

  const ready = result?.following === following ? result : null;

  return (
    <section aria-labelledby="latest-comments">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="latest-comments" className="headline text-2xl text-foreground">Latest comments</h2>
        {me && (
          <div className="flex gap-1">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={following === value}
                onClick={() => setFollowing(value)}
                className={cn(
                  "min-h-9 rounded-chip px-3 text-sm font-semibold transition-colors",
                  following === value ? "bg-accent text-accent-foreground" : "text-foreground-muted hover:bg-surface-hover"
                )}
              >
                {value ? "Following" : "Everyone"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4">
        {!ready ? (
          <p className="text-sm text-foreground-muted">Loading…</p>
        ) : ready.comments.length > 0 ? (
          <CommentList comments={ready.comments} />
        ) : (
          <p className="text-sm text-foreground-muted">
            {ready.error ??
              (following
                ? "Nothing yet from members you follow. Open someone's profile to follow them."
                : "No comments yet. Open any story and start the conversation.")}
          </p>
        )}
      </div>
    </section>
  );
}
