import type { Metadata } from "next";
import Link from "next/link";
import { Activity } from "@/components/community/activity";
import { AiModerator } from "@/components/community/ai-moderator";
import { Discussed } from "@/components/community/discussed";
import { Leaderboard } from "@/components/community/leaderboard";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/community/styles";
import { JsonLd } from "@/components/seo/json-ld";
import { pageSchema } from "@/lib/schema";
import { pageMetadata, SITE_NAME } from "@/lib/site";

const TITLE = "Gaming Community";
const DESCRIPTION = `Talk about gaming news with other ${SITE_NAME} readers, see the top commenters, and send in news and leaks.`;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/community" });

export default function CommunityPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <JsonLd data={pageSchema({ name: TITLE, description: DESCRIPTION, pathname: "/community" })} />
      <h1 className="headline text-4xl text-foreground">Community</h1>
      <p className="mt-2 max-w-2xl text-foreground-muted">
        Say what you think about the news, follow your games, and send us what you spot. Every story or game you
        discuss earns 2 points, every upvote 1, and every tip we publish 10.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/tip" className={PRIMARY_BUTTON}>Send news or a leak</Link>
        <Link href="/account" className={SECONDARY_BUTTON}>Your account</Link>
      </div>
      <Discussed />
      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <Leaderboard />
        <Activity />
      </div>
      <AiModerator />
    </div>
  );
}
