"use client";

import { useState } from "react";
import { CommentTree } from "@/components/comments/comment-tree";
import { useThread } from "@/components/comments/use-thread";
import { SignIn } from "@/components/community/sign-in";
import { StarPicker, Stars } from "@/components/community/stars";
import { FIELD, PRIMARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage } from "@/lib/community";
import { MAX_COMMENT, type Comment } from "@/types/community";

/** Members' star ratings and opinions of a game. The same list shows on the game's page and on reviews of it. */
export function PlayerReviews({ slug, label }: { slug: string; label: string }) {
  const page = `/game/${slug}`;
  const { me, thread, error, reload } = useThread(page);
  if (!thread) return <p className="text-sm text-foreground-muted">{error || "Loading…"}</p>;

  const reviews = thread.comments.filter((c) => c.stars !== null);
  const rated = reviews.filter((c) => !c.pending);
  const average = rated.reduce((sum, c) => sum + c.stars!, 0) / rated.length;
  const mine = reviews.find((c) => c.mine);

  return (
    <>
      {rated.length > 0 && (
        <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="headline text-4xl tabular-nums text-foreground">{average.toFixed(1)}</span>
          <Stars value={Number(average.toFixed(1))} />
          <span className="text-sm text-foreground-muted">from {rated.length} {rated.length === 1 ? "player" : "players"}</span>
        </p>
      )}
      {me ? (
        <ReviewForm key={mine?.id ?? 0} page={page} label={label} mine={mine} onPosted={reload} />
      ) : (
        <SignIn label="Sign in to rate this game" />
      )}
      {reviews.length === 0 ? (
        <p className="mt-6 text-foreground-muted">No player reviews yet. Played it? Yours can be the first.</p>
      ) : (
        <CommentTree comments={reviews} all={thread.comments} page={page} me={me} onChange={reload} />
      )}
    </>
  );
}

function ReviewForm({ page, label, mine, onPosted }: { page: string; label: string; mine?: Comment; onPosted: () => void }) {
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stars) return setMessage("Choose 1 to 5 stars first.");
    const values = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { pending } = await api<{ pending: boolean }>("/comments", {
        page,
        stars,
        body: values.get("body"),
        spoiler: values.has("spoiler"),
      });
      setMessage(pending ? "Sent. It counts and shows up for everyone once we've checked it." : "Saved. Thanks!");
      onPosted();
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4">
      <p className="font-bold text-foreground">{mine ? "Your rating" : `Played ${label}? Rate it`}</p>
      <StarPicker value={stars} onChange={setStars} />
      <textarea
        name="body"
        maxLength={MAX_COMMENT}
        rows={3}
        defaultValue={mine?.body}
        aria-label="Your experience"
        placeholder="How was it? (optional)"
        className={FIELD}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-9 items-center gap-2 text-sm text-foreground-muted">
          <input type="checkbox" name="spoiler" defaultChecked={mine?.spoiler} className="accent-accent" />
          Contains spoilers
        </label>
        <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>{mine ? "Update review" : "Post review"}</button>
      </div>
      {message && <p role="status" className="text-sm font-semibold text-foreground">{message}</p>}
    </form>
  );
}
