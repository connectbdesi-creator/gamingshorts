"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/community/avatar";
import { CommentList } from "@/components/community/comment-list";
import { LogOutButton } from "@/components/community/log-out-button";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage } from "@/lib/community";
import { formatDate } from "@/lib/format";
import { getPlatform } from "@/lib/platforms";
import { SITE_NAME } from "@/lib/site";
import type { Profile } from "@/types/community";

const BADGES: { label: string; about: string; earned: (p: Profile) => boolean }[] = [
  { label: "First comment", about: "Joined the conversation", earned: (p) => p.commentCount >= 1 },
  { label: "Regular", about: "25 comments", earned: (p) => p.commentCount >= 25 },
  { label: "Crowd favorite", about: "50 upvotes from other members", earned: (p) => p.upvotes >= 50 },
  { label: "Source", about: "A tip became a story", earned: (p) => p.tipCount >= 1 },
  { label: "Insider", about: "10 tips became stories", earned: (p) => p.tipCount >= 10 },
];

export function MemberProfile() {
  const id = Number(useSearchParams().get("id")) || 0;
  const [result, setResult] = useState<{ id: number; profile?: Profile; error?: string } | null>(null);

  useEffect(() => {
    let current = true;
    api<Profile>(`/members/${id}`)
      .then((profile) => {
        if (!current) return;
        document.title = `${profile.name} | ${SITE_NAME}`;
        setResult({ id, profile });
      })
      .catch((e) => current && setResult({ id, error: errorMessage(e) }));
    return () => {
      current = false;
    };
  }, [id]);

  if (result?.id !== id) return <p className="text-sm text-foreground-muted">Loading…</p>;
  if (!result.profile) {
    return (
      <p className="text-foreground-muted">
        {result.error}{" "}
        <Link href="/community" className="font-semibold text-accent">Back to the community</Link>
      </p>
    );
  }
  return <ProfileView profile={result.profile} onChange={(profile) => setResult({ id, profile })} />;
}

function ProfileView({ profile: p, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  const [error, setError] = useState("");
  // The team runs the site, so it doesn't compete for points or badges.
  const badges = p.staff ? [] : BADGES.filter((b) => b.earned(p));
  const stats = [
    ...(p.staff ? [] : [{ value: p.points, label: "Points" }]),
    { value: p.commentCount, label: "Comments" },
    { value: p.upvotes, label: "Upvotes" },
    { value: p.tipCount, label: "Tips published" },
    { value: p.games.length, label: "Games followed" },
  ];

  async function toggleFollow() {
    setError("");
    try {
      onChange({
        ...p,
        ...(await api<Pick<Profile, "followedByMe" | "followers">>(`/members/${p.id}/follow`, { on: !p.followedByMe })),
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-start gap-5">
        <Avatar member={p} size="lg" />
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="headline break-words text-4xl text-foreground">{p.name}</h1>
          <p className="mt-1 text-sm text-foreground-subtle">
            {p.staff && (p.ai ? "AI moderator. " : `${SITE_NAME} team. `)}
            {p.rank && `#${p.rank} of all time. `}
            Joined {formatDate(p.joinedAt)}. {p.followers} {p.followers === 1 ? "follower" : "followers"}, {p.following} following.
          </p>
          {p.bio && <p className="mt-3 max-w-prose break-words text-foreground">{p.bio}</p>}
          {p.platforms.length > 0 && (
            <p className="mt-2 text-sm text-foreground-muted">
              Plays on {p.platforms.map((slug) => getPlatform(slug)?.label).join(", ")}
            </p>
          )}
        </div>
        <div>
          {p.isMe ? (
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/account" className={SECONDARY_BUTTON}>Edit profile</Link>
              <LogOutButton />
            </div>
          ) : (
            <button type="button" aria-pressed={p.followedByMe} onClick={toggleFollow} className={p.followedByMe ? SECONDARY_BUTTON : PRIMARY_BUTTON}>
              {p.followedByMe ? "Following" : "Follow"}
            </button>
          )}
          {error && <p role="alert" className="mt-2 text-sm font-semibold text-accent">{error}</p>}
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 sm:flex sm:justify-between">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="text-sm text-foreground-muted">{s.label}</dt>
            <dd className="headline text-3xl tabular-nums text-foreground">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="contributions">
            <h2 id="contributions" className="headline text-2xl text-foreground">News and leaks sent in</h2>
            {p.contributions.length > 0 ? (
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {p.contributions.map((c) => (
                  <li key={`${c.story}-${c.reviewedAt}`} className="flex items-baseline gap-3 py-3">
                    <span className="w-12 shrink-0 text-xs font-bold text-accent">{c.kind === "leak" ? "Leak" : "News"}</span>
                    <Link href={`/news/${c.story}`} prefetch={false} className="font-semibold text-foreground hover:text-accent">
                      {c.storyTitle}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-foreground-muted">
                {p.isMe ? (
                  <>Spotted something? <Link href="/tip" className="font-semibold text-accent">Send a tip</Link> and get credit when we publish it.</>
                ) : (
                  "None published yet."
                )}
              </p>
            )}
          </section>

          <section aria-labelledby="recent">
            <h2 id="recent" className="headline text-2xl text-foreground">Recent comments</h2>
            <div className="mt-4">
              {p.recent.length > 0 ? (
                <CommentList comments={p.recent} showAuthor={false} />
              ) : (
                <p className="text-sm text-foreground-muted">No comments yet.</p>
              )}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-10">
          <section aria-labelledby="games">
            <h2 id="games" className="headline text-2xl text-foreground">Follows {p.games.length} {p.games.length === 1 ? "game" : "games"}</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {p.games.map((game) => (
                <li key={game.slug}>
                  <Link
                    href={`/game/${game.slug}`}
                    prefetch={false}
                    className="inline-flex min-h-10 items-center rounded-chip border border-border bg-surface px-3 text-sm font-semibold text-foreground hover:border-accent"
                  >
                    {game.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {badges.length > 0 && (
            <section aria-labelledby="badges">
              <h2 id="badges" className="headline text-2xl text-foreground">Badges</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {badges.map((b) => (
                  <li key={b.label}>
                    <p className="font-bold text-foreground">{b.label}</p>
                    <p className="text-sm text-foreground-muted">{b.about}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
