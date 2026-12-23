import Link from "next/link";

/** Says plainly that an AI helps run the community. Its account comes from migrations/0001_community.sql. */
const AI_MEMBER_ID = 1;

export function AiModerator() {
  return (
    <section aria-labelledby="moderator" className="mt-10 max-w-3xl rounded-card border border-border bg-surface p-5">
      <h2 id="moderator" className="font-bold text-foreground">Your moderator is an AI</h2>
      <p className="mt-1 text-sm leading-relaxed text-foreground-muted">
        <Link href={`/member?id=${AI_MEMBER_ID}`} prefetch={false} className="font-semibold text-accent hover:text-accent-hover">
          GamingShorts AI
        </Link>{" "}
        checks first comments and tips. Conversations are yours: it joins in only when a comment has had no reply for a
        day. Its replies are always marked as AI.
      </p>
    </section>
  );
}
