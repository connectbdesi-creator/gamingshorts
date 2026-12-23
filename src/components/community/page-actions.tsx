"use client";

import { MessageSquare, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { VoteButtons } from "@/components/community/vote-buttons";
import { errorMessage } from "@/lib/community";
import { useDiscussion } from "@/lib/discussion";
import { cn } from "@/lib/utils";

/** Votes, comment count and player rating of a story or game ("/news/…" or "/game/…"). */
export function PageActions({
  page,
  onOpenComments,
  className,
}: {
  page: string;
  /** When provided, opens the comments in place instead of going to the page. */
  onOpenComments?: () => void;
  className?: string;
}) {
  const { score, comments, ratings, stars, me, myVote, vote } = useDiscussion(page);
  const [message, setMessage] = useState<React.ReactNode>(null);

  async function castVote(value: 1 | -1) {
    if (!me) return setMessage(<><Link href="/account" className="text-accent underline">Sign in</Link> to vote.</>);
    setMessage(null);
    try {
      await vote(value);
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }

  const count = (
    <>
      <MessageSquare className="size-4" aria-hidden />
      {comments === 0 ? "Comment" : `${comments} ${comments === 1 ? "comment" : "comments"}`}
    </>
  );
  const countStyle = "inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-foreground-muted transition-colors hover:text-accent";

  return (
    <div className={cn("flex flex-wrap items-center gap-x-4", className)}>
      <div className="-ml-2.5">
        <VoteButtons score={score} myVote={myVote} emptyLabel="Vote" onVote={castVote} />
      </div>
      {onOpenComments ? (
        <button type="button" onClick={onOpenComments} className={countStyle}>{count}</button>
      ) : (
        <Link href={`${page}#comments`} prefetch={false} className={countStyle}>{count}</Link>
      )}
      {ratings > 0 && (
        <Link href={`${page}#reviews`} prefetch={false} aria-label={`Player rating: ${(stars / ratings).toFixed(1)} out of 5`} className={countStyle}>
          <Star className="size-4 fill-accent text-accent" aria-hidden />
          {(stars / ratings).toFixed(1)} from {ratings} {ratings === 1 ? "player" : "players"}
        </Link>
      )}
      {message && <p role="status" className="text-sm font-semibold text-foreground">{message}</p>}
    </div>
  );
}
