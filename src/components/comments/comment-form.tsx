"use client";

import Link from "next/link";
import { useState } from "react";
import { FIELD, PRIMARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage } from "@/lib/community";
import { MAX_COMMENT, type Me } from "@/types/community";

export function CommentForm({
  page,
  me,
  parentId,
  onPosted,
}: {
  page: string;
  me: Me;
  parentId?: number;
  /** `pending`: it waits for a check, and the form says so. */
  onPosted: (pending: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const isReply = parentId !== undefined;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      const { pending } = await api<{ pending: boolean }>("/comments", {
        page,
        parentId,
        body: values.get("body"),
        spoiler: values.has("spoiler"),
      });
      form.reset();
      setMessage(pending ? "Sent. It shows up for everyone once we've checked it." : "");
      onPosted(pending);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <textarea
        name="body"
        required
        minLength={2}
        maxLength={MAX_COMMENT}
        rows={isReply ? 2 : 3}
        aria-label={isReply ? "Your reply" : "Your comment"}
        placeholder={isReply ? "Write a reply" : "What do you think?"}
        className={FIELD}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-9 items-center gap-2 text-sm text-foreground-muted">
          <input type="checkbox" name="spoiler" className="accent-accent" />
          Contains spoilers
        </label>
        <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>{isReply ? "Reply" : "Post comment"}</button>
      </div>
      {message && <p role="status" className="text-sm font-semibold text-foreground">{message}</p>}
      {!isReply && (
        <p className="text-xs text-foreground-subtle">
          Posting as {me.name}. <Link href="/account" className="underline hover:text-foreground">Change your name</Link>
        </p>
      )}
    </form>
  );
}
