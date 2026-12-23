"use client";

import { useState } from "react";
import { CommentForm } from "@/components/comments/comment-form";
import { Avatar } from "@/components/community/avatar";
import { MemberLink } from "@/components/community/member-link";
import { Stars } from "@/components/community/stars";
import { TEXT_BUTTON } from "@/components/community/styles";
import { VoteButtons } from "@/components/community/vote-buttons";
import { RelativeTime } from "@/components/format/relative-time";
import { api, errorMessage } from "@/lib/community";
import type { Comment, Me } from "@/types/community";

export function CommentItem({
  comment: c,
  page,
  me,
  onChange,
}: {
  comment: Comment;
  page: string;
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

        {c.stars && <Stars value={c.stars} className="mt-1 block w-fit" />}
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
            <div className="-ml-2.5">
              <VoteButtons score={vote.score} myVote={vote.myVote} disabled={c.mine} onVote={castVote} />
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
            <CommentForm
              page={page}
              me={me}
              parentId={c.id}
              onPosted={(pending) => {
                if (!pending) setReplying(false);
                onChange();
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
