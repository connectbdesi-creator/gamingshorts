"use client";

import Link from "next/link";
import { useState } from "react";
import { SignIn } from "@/components/community/sign-in";
import { FIELD, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_BUTTON } from "@/components/community/styles";
import { FollowButton } from "@/components/games/follow-button";
import { api, errorMessage, setMe, useSession } from "@/lib/community";
import { PLATFORMS } from "@/lib/platforms";
import { MAX_BIO, MAX_NAME, type Me } from "@/types/community";

export function Account() {
  const { status, me } = useSession();
  if (status === "loading") return <p className="text-sm text-foreground-muted">Loading…</p>;
  if (me) return <EditProfile key={me.id} me={me} />;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-foreground-muted">
        Sign in to comment, send us news and leaks, and keep the games you follow on every device. You pick a public
        name. We never see your password, and we don&apos;t store your Google name, email or photo.
      </p>
      <SignIn />
      <p className="text-sm text-foreground-subtle">
        You must be 13 or older. By signing in you accept our{" "}
        <Link href="/terms" className="underline hover:text-foreground">terms</Link> and{" "}
        <Link href="/privacy-policy" className="underline hover:text-foreground">privacy policy</Link>.
      </p>
    </div>
  );
}

function EditProfile({ me }: { me: Me }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(async () => {
      const saved = await api<{ me: Me }>("/me", {
        name: form.get("name"),
        bio: form.get("bio"),
        platforms: form.getAll("platforms"),
      });
      setMe(saved.me);
      setMessage("Saved.");
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={save} className="flex flex-col gap-5">
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
          Public name
          <input name="name" required minLength={2} maxLength={MAX_NAME} defaultValue={me.name} autoComplete="nickname" className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
          About you
          <textarea name="bio" rows={3} maxLength={MAX_BIO} defaultValue={me.bio} placeholder="What are you playing?" className={FIELD} />
        </label>
        <fieldset>
          <legend className="text-sm font-semibold text-foreground">I play on</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <label
                key={p.slug}
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-chip border border-border bg-surface px-3 text-sm font-semibold text-foreground has-checked:border-accent"
              >
                <input type="checkbox" name="platforms" value={p.slug} defaultChecked={me.platforms.includes(p.slug)} className="accent-accent" />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>Save profile</button>
          <Link href={`/member?id=${me.id}`} prefetch={false} className={SECONDARY_BUTTON}>View my profile</Link>
          <p role="status" className="text-sm font-semibold text-foreground-muted">{message}</p>
        </div>
      </form>

      <section aria-labelledby="my-games">
        <h2 id="my-games" className="headline text-2xl text-foreground">Games you follow</h2>
        {me.games.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {me.games.map((game) => <FollowButton key={game.slug} game={game} showName />)}
          </div>
        ) : (
          <p className="mt-2 text-sm text-foreground-muted">None yet. Tap Follow on any game or story and it shows on your profile.</p>
        )}
      </section>

      <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4">
        <button
          type="button"
          disabled={busy}
          className={TEXT_BUTTON}
          onClick={() => run(async () => { await api("/sign-out", {}); setMe(null); })}
        >
          Sign out
        </button>
        <button
          type="button"
          disabled={busy}
          className={TEXT_BUTTON}
          onClick={() =>
            confirming ? run(async () => { await api("/me/delete", {}); setMe(null); }) : setConfirming(true)
          }
        >
          {confirming ? "Tap again to delete your account, comments and tips for good" : "Delete my account"}
        </button>
      </div>
    </div>
  );
}
