"use client";

import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { CommentForm } from "@/components/comments/comment-form";
import { Avatar } from "@/components/community/avatar";
import { MemberLink } from "@/components/community/member-link";
import { TEXT_BUTTON } from "@/components/community/styles";
import { RelativeTime } from "@/components/format/relative-time";
import { api, errorMessage } from "@/lib/community";
import { cn } from "@/lib/utils";
import type { Comment, Me } from "@/types/community";

export function CommentItem({
  comment: c,
  story,
  me,
  onChange,
}: {
  comment: Comment;
  story: string;
  me: Me | null;
  onChange: () => void;
}) {
  const [vote, setVote] = useState({ score: c.score, myVote: c.myVote });
  const [revealed, setRevealed] = useState(!c.spoiler);
  const [replying, setReplying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<void>) {
    setMessage("");
    if (!me) return setMessage("Sign in first.");
    try {
      await action();
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }

  const castVote = (value: 1 | -1) =>
    run(async () => {
      setVote(await api<typeof vote>(`/comments/${c.id}/vote`, { value: vote.myVote === value ? 0 : value }));
    });

  const deleteButton = c.mine && (
    <button
      type="button"
      className={TEXT_BUTTON}
      onClick={() =>
        confirming ? run(async () => { await api(`/comments/${c.id}/delete`, {}); onChange(); }) : setConfirming(true)
      }
    >
      {confirming ? "Tap again to delete" : "Delete"}
    </button>
  );

  return (
    <div className="flex gap-3">
      <Avatar member={c.author} />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-foreground-subtle">
          <span className="text-sm">
            <MemberLink member={c.author} />
          </span>{" "}
          {c.author.points > 0 && `${c.author.points} points, `}
          <RelativeTime dateStr={c.createdAt} />
        </p>

        {revealed ? (
          <p className="mt-1 whitespace-pre-line break-words text-foreground">{c.body}</p>
        ) : (
          <button type="button" onClick={() => setRevealed(true)} className="mt-1 min-h-9 text-sm font-semibold text-accent">
            Contains spoilers. Tap to show.
          </button>
        )}

        {c.pending ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-4">
            <p className="text-xs font-semibold text-foreground-subtle">Waiting to be checked. Only you can see it.</p>
            {deleteButton}
          </div>
        ) : (
          <div className="mt-1 flex flex-wrap items-center gap-x-4">
            <div className="flex items-center gap-2">
              <VoteButton label="Upvote" active={vote.myVote === 1} disabled={c.mine} onClick={() => castVote(1)}>
                <ThumbsUp className="size-4" />
              </VoteButton>
              <span className="text-sm font-bold tabular-nums text-foreground" aria-label={`Score ${vote.score}`}>{vote.score}</span>
              <VoteButton label="Downvote" active={vote.myVote === -1} disabled={c.mine} onClick={() => castVote(-1)}>
                <ThumbsDown className="size-4" />
              </VoteButton>
            </div>
            {me && (
              <button type="button" aria-expanded={replying} onClick={() => setReplying(!replying)} className={TEXT_BUTTON}>Reply</button>
            )}
            {me && !c.mine && (
              <button
                type="button"
                className={TEXT_BUTTON}
                onClick={() => run(async () => { await api(`/comments/${c.id}/report`, {}); setMessage("Thanks, we'll take a look."); })}
              >
                Report
              </button>
            )}
            {deleteButton}
          </div>
        )}
        {message && <p role="status" className="text-sm font-semibold text-foreground">{message}</p>}
        {replying && me && (
          <div className="mt-2">
            <CommentForm story={story} me={me} parentId={c.id} onPosted={onChange} />
          </div>
        )}
      </div>
    </div>
  );
}

function VoteButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-chip transition-colors disabled:opacity-40",
        active ? "text-accent" : "text-foreground-subtle enabled:hover:text-accent"
      )}
    >
      {children}
    </button>
  );
}
