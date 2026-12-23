import type { Metadata } from "next";
import Link from "next/link";
import { RSS_SOURCES } from "../../../scripts/ingest/sources";
import { CONTACT_EMAIL, SITE_OPERATOR } from "@/lib/legal";
import { JsonLd } from "@/components/seo/json-ld";
import { pageSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/site";

const TITLE = "About Us";
const DESCRIPTION = `What ${SITE_OPERATOR} covers, which outlets our news comes from, how stories are written and checked, and how to reach us.`;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/about" });

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <JsonLd data={pageSchema({ type: "AboutPage", name: TITLE, description: DESCRIPTION, pathname: "/about" })} />
      <h1 className="mb-6 text-2xl font-bold text-foreground">About {SITE_OPERATOR}</h1>

      <div className="flex flex-col gap-5 text-sm leading-relaxed text-foreground-muted">
        <p>
          {SITE_OPERATOR} covers video game news in 60 words or fewer: upcoming games, leaks, releases,
          reviews, patches, esports and industry news. News only: no guides, no deals.
        </p>

        <p>
          We are a news aggregator, not a news publisher, and we don&apos;t do original reporting. Each story sums up
          the news in our own words, lists the outlets covering it with a note on what each one adds, and links to
          their reports so you can read them in full.
        </p>

        <h2 className="mt-2 text-lg font-semibold text-foreground">
          What we cover
        </h2>
        <p>
          Upcoming games, leaks and rumors, releases, reviews, patches, industry
          news and esports, tagged by
          platform (PC, PlayStation, Xbox, Nintendo, Mobile, VR) so you can
          filter down to what you actually play.
        </p>

        <h2 id="how-it-works" className="mt-2 scroll-mt-28 text-lg font-semibold text-foreground">
          How it works
        </h2>
        <p>
          Software collects headlines from a fixed list of gaming outlets and uses AI to draft
          a short summary. A second AI review then compares each draft with the original report
          and decides whether to publish it. People run the site and handle corrections, but they
          do not read every story first. A few older summaries were never reviewed. They carry a
          note saying so.
        </p>

        <h2 className="mt-2 text-lg font-semibold text-foreground">
          Where the news comes from
        </h2>
        <p>
          We follow {RSS_SOURCES.length} outlets and official channels:{" "}
          {new Intl.ListFormat("en-US").format(RSS_SOURCES.map((s) => s.name))}. Every story names the ones it is based on.
        </p>

        <h2 id="corrections" className="mt-2 scroll-mt-28 text-lg font-semibold text-foreground">
          Corrections
        </h2>
        <p>
          When a story turns out to be wrong, we fix it on the same page. If you spot a mistake, tell us through{" "}
          <Link href="/contact" className="font-medium text-accent hover:text-accent-hover">
            Contact Us
          </Link>{" "}
          with a link to the story.
        </p>

        <h2 className="mt-2 text-lg font-semibold text-foreground">
          Leaks and rumors
        </h2>
        <p>
          Leaks have their own section and are always marked unconfirmed. We say who made the
          claim, and we never publish stolen files or leaked footage. Readers can{" "}
          <Link href="/tip" className="font-medium text-accent hover:text-accent-hover">
            send a tip
          </Link>
          , which is checked before anything is published.
        </p>

        <h2 className="mt-2 text-lg font-semibold text-foreground">
          The community and its AI moderator
        </h2>
        <p>
          Comments and player reviews are written by members. GamersHUD AI is an AI account that checks first
          comments and tips, and replies to a comment only when nobody else has within a day. Its replies are always
          marked as AI, and it can be wrong.
        </p>

        <h2 className="mt-2 text-lg font-semibold text-foreground">
          Game pictures and details
        </h2>
        <p>
          Release dates, game details and most pictures come from{" "}
          <a href="https://rawg.io/" target="_blank" rel="noopener" className="font-medium text-accent hover:text-accent-hover">
            RAWG
          </a>
          , a video game database. Other pictures come from official store pages, press sites and free photo libraries, and
          are credited on the story. Game names, artwork and screenshots belong to their publishers and developers.
        </p>

        <h2 className="mt-2 text-lg font-semibold text-foreground">
          Get in touch
        </h2>
        <p>
          Questions, corrections, or takedown requests: see{" "}
          <Link href="/contact" className="font-medium text-accent hover:text-accent-hover">
            Contact Us
          </Link>{" "}
          or email{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-medium text-accent hover:text-accent-hover"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
