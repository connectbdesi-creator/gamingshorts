"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CommentForm } from "@/components/comments/comment-form";
import { CommentItem } from "@/components/comments/comment-item";
import { MemberLink } from "@/components/community/member-link";
import { SignIn } from "@/components/community/sign-in";
import { api, errorMessage, useSession } from "@/lib/community";
import type { Comment, Member } from "@/types/community";

interface Thread {
  comments: Comment[];
  tippedBy: Member | null;
}

/** A story's comments. Nothing loads until the reader scrolls near them. */
export function Comments({ story }: { story: string }) {
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "600px" }
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} id="comments" aria-labelledby="comments-title" className="mt-14 max-w-3xl scroll-mt-28">
      <h2 id="comments-title" className="headline text-2xl text-foreground">Comments</h2>
      {near && <CommentThread story={story} />}
    </section>
  );
}

function CommentThread({ story }: { story: string }) {
  const { me } = useSession();
  const [thread, setThread] = useState<Thread | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const memberId = me?.id;
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let current = true;
    api<Thread>(`/comments?story=${encodeURIComponent(story)}`)
      .then((data) => current && setThread(data))
      .catch((e) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
  }, [story, version, memberId]);

  if (error && !thread) return <p className="mt-2 text-sm text-foreground-muted">{error}</p>;
  if (!thread) return <p className="mt-2 text-sm text-foreground-muted">Loading…</p>;

  const replies = (id: number) => thread.comments.filter((c) => c.parentId === id).toReversed();
  const topLevel = thread.comments
    .filter((c) => c.parentId === null)
    .sort((a, b) => b.score - a.score || b.id - a.id);

  return (
    <>
      {thread.tippedBy && (
        <p className="mt-2 text-sm text-foreground-muted">
          Story sent in by <MemberLink member={thread.tippedBy} />. <Link href="/tip" className="font-semibold text-accent">Send yours</Link>
        </p>
      )}
      <div className="mt-4">
        {me ? <CommentForm story={story} me={me} onPosted={reload} /> : <SignIn label="Sign in to comment" />}
      </div>
      {topLevel.length === 0 ? (
        <p className="mt-6 text-foreground-muted">No comments yet. What do you think?</p>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {topLevel.map((c) => (
            <li key={c.id} className="py-5">
              <CommentItem comment={c} story={story} me={me} onChange={reload} />
              {replies(c.id).length > 0 && (
                <ul className="ml-5 mt-4 flex flex-col gap-4 border-l-2 border-border pl-4 sm:ml-12">
                  {replies(c.id).map((r) => (
                    <li key={r.id}>
                      <CommentItem comment={r} story={story} me={me} onChange={reload} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
