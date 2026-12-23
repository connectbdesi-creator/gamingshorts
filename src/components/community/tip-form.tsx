"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SignIn } from "@/components/community/sign-in";
import { FIELD, PRIMARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage, useSession } from "@/lib/community";
import { MAX_TIP, type MyTip } from "@/types/community";

const STATUS = { pending: "Being checked", accepted: "Published", declined: "Not used" };

export function TipForm() {
  const { status, me } = useSession();
  const [tips, setTips] = useState<MyTip[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const memberId = me?.id;

  useEffect(() => {
    if (!memberId) return;
    let current = true;
    api<{ tips: MyTip[] }>("/tips")
      .then((data) => current && setTips(data.tips))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [memberId]);

  if (status === "loading") return <p className="text-sm text-foreground-muted">Loading…</p>;
  if (!me) return <SignIn label="Sign in to send a tip" />;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      await api("/tips", Object.fromEntries(new FormData(form)));
      form.reset();
      setMessage("Thanks! We'll check it, and your profile gets the credit if we publish it.");
      setTips((await api<{ tips: MyTip[] }>("/tips")).tips);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <fieldset>
          <legend className="text-sm font-semibold text-foreground">What is it?</legend>
          <div className="mt-2 flex gap-2">
            {(["news", "leak"] as const).map((kind) => (
              <label
                key={kind}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-chip border border-border bg-surface px-4 text-sm font-semibold text-foreground has-checked:border-accent"
              >
                <input type="radio" name="kind" value={kind} defaultChecked={kind === "news"} className="accent-accent" />
                {kind === "news" ? "News" : "Leak or rumor"}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
          Which game?
          <input name="game" maxLength={80} placeholder="Leave empty if it isn't about one game" className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
          What happened?
          <textarea name="details" required minLength={20} maxLength={MAX_TIP} rows={5} className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
          Link to where you saw it
          <input name="sourceUrl" type="url" required placeholder="https://" className={FIELD} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>Send tip</button>
          <p role="status" className="text-sm font-semibold text-foreground-muted">{message}</p>
        </div>
      </form>

      {tips.length > 0 && (
        <section aria-labelledby="my-tips">
          <h2 id="my-tips" className="headline text-2xl text-foreground">Your tips</h2>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {tips.map((tip) => (
              <li key={tip.id} className="py-3">
                <p className="line-clamp-2 break-words text-foreground">{tip.details}</p>
                <p className="mt-1 text-sm text-foreground-subtle">
                  {STATUS[tip.status]}
                  {tip.story && (
                    <>
                      {": "}
                      <Link href={`/news/${tip.story}`} prefetch={false} className="font-semibold text-accent">read the story</Link>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
