"use client";

import Link from "next/link";
import { CommentForm } from "@/components/comments/comment-form";
import { CommentTree } from "@/components/comments/comment-tree";
import { useThread } from "@/components/comments/use-thread";
import { MemberLink } from "@/components/community/member-link";
import { SignIn } from "@/components/community/sign-in";

/** The comments of a story or game. Player reviews have their own list: player-reviews.tsx. */
export function CommentThread({ page }: { page: string }) {
  const { me, thread, error, reload } = useThread(page);
  if (!thread) return <p className="text-sm text-foreground-muted">{error || "Loading…"}</p>;
  const comments = thread.comments.filter((c) => c.parentId === null && c.stars === null);

  return (
    <>
      {thread.tippedBy && (
        <p className="mb-4 text-sm text-foreground-muted">
          Story sent in by <MemberLink member={thread.tippedBy} />. <Link href="/tip" className="font-semibold text-accent">Send yours</Link>
        </p>
      )}
      {me ? <CommentForm page={page} me={me} onPosted={reload} /> : <SignIn label="Sign in to comment" />}
      {comments.length === 0 ? (
        <p className="mt-6 text-foreground-muted">No comments yet. What do you think?</p>
      ) : (
        <CommentTree comments={comments} all={thread.comments} page={page} me={me} onChange={reload} />
      )}
    </>
  );
}
