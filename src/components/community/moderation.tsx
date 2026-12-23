"use client";

import { useEffect, useState } from "react";
import { CommentList } from "@/components/community/comment-list";
import { MemberLink } from "@/components/community/member-link";
import { SignIn } from "@/components/community/sign-in";
import { FIELD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage, useSession } from "@/lib/community";
import type { ModerationQueue } from "@/types/community";

/** The API refuses anyone who isn't staff; this page only shows what it returns. */
export function Moderation() {
  const { status, me } = useSession();
  const [queue, setQueue] = useState<ModerationQueue | null>(null);
  const [error, setError] = useState("");
  const staff = me?.staff ?? false;

  useEffect(() => {
    if (!staff) return;
    api<ModerationQueue>("/moderation").then(setQueue).catch((e) => setError(errorMessage(e)));
  }, [staff]);

  if (status === "loading") return null;
  if (!me) return <SignIn />;
  if (!staff) return <p className="text-foreground-muted">This page is for the site&apos;s team.</p>;

  async function decide(path: string, body: object) {
    setError("");
    try {
      await api(`/moderation${path}`, body);
      setQueue(await api<ModerationQueue>("/moderation"));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="flex flex-col gap-12">
      {error && <p role="alert" className="font-semibold text-accent">{error}</p>}
      <section>
        <h2 className="headline mb-4 text-2xl text-foreground">Comments to check ({queue?.comments.length ?? 0})</h2>
        <div className="flex flex-col gap-6">
          {queue?.comments.map((c) => (
            <div key={c.id}>
              <CommentList comments={[c]} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" className={PRIMARY_BUTTON} onClick={() => decide(`/comments/${c.id}`, { action: "approve" })}>Approve</button>
                <button type="button" className={SECONDARY_BUTTON} onClick={() => decide(`/comments/${c.id}`, { action: "remove" })}>Remove</button>
                <button type="button" className={SECONDARY_BUTTON} onClick={() => decide(`/comments/${c.id}`, { action: "ban" })}>Ban member</button>
                {c.reports > 0 && <span className="text-sm text-foreground-muted">{c.reports} reports</span>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="headline mb-4 text-2xl text-foreground">Tips to check ({queue?.tips.length ?? 0})</h2>
        <ul className="divide-y divide-border border-y border-border">
          {queue?.tips.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 py-5">
              <p className="text-sm text-foreground-muted">
                <MemberLink member={t.author} /> sent {t.kind === "leak" ? "a leak" : "news"}{t.game && ` about ${t.game}`}
              </p>
              <p className="whitespace-pre-line break-words text-foreground">{t.details}</p>
              <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-sm font-semibold text-accent">{t.sourceUrl}</a>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void decide(`/tips/${t.id}`, { action: "accept", story: new FormData(e.currentTarget).get("story") });
                }}
              >
                <input name="story" required aria-label="Address of the published story" placeholder="Address of the published story" className={`${FIELD} max-w-sm`} />
                <button type="submit" className={PRIMARY_BUTTON}>Credit member</button>
                <button type="button" className={SECONDARY_BUTTON} onClick={() => decide(`/tips/${t.id}`, { action: "decline" })}>Decline</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
