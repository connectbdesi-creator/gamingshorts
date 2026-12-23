import type { SummarizedArticle } from "../card-schema";
import { isSameStory } from "../dedup";
import { mergeArticles } from "../summarize";
import { hashId, slugify } from "../slugify";
import { isWithinHours } from "@/lib/format";
import { gameLabel, gameSlug } from "@/lib/game-names";
import type { Card, CardSource, PendingStory } from "@/types/card";
import type { Draft, MergedClusterLogEntry } from "./types";

// How far back to look, among published and waiting stories, for coverage of
// the same news.
const CLUSTER_WINDOW_HOURS = 24;

function buildPending(
  summary: SummarizedArticle,
  flags: string[],
  drafts: Draft[],
  usedSlugs: Set<string>
): PendingStory {
  const slug = slugify(summary.headline, usedSlugs);
  usedSlugs.add(slug);

  return {
    card: {
      id: hashId(drafts[0].candidate.link),
      slug,
      headline: summary.headline,
      summary: summary.summary,
      category: summary.category,
      platform_tags: summary.platform_tags,
      sources: drafts.map(toSource),
      published_at: drafts[0].publishedAt,
      hype_signal: summary.hype_signal,
      game: summary.game_label ? gameSlug(summary.game_label) : null,
      game_label: summary.game_label ? gameLabel(summary.game_label) : null,
      checked: false,
    },
    source_headlines: drafts.map((d) => d.candidate.title),
    flags,
    created_at: new Date().toISOString(),
  };
}

function toSource(draft: Draft): CardSource {
  return { name: draft.candidate.source.name, url: draft.candidate.link };
}

export interface ClusterResult {
  newStories: PendingStory[];
  mergedClustersLog: MergedClusterLogEntry[];
  timingMs: number;
}

/**
 * Groups drafts that cover the same news into one story each. A draft matching
 * a story we already have only adds its outlet to that story's sources
 * (`existingCards` is edited in place). Needs every shard's drafts at once.
 */
export async function clusterAndBuildCards(
  drafts: Draft[],
  existingCards: Card[]
): Promise<ClusterResult> {
  const startedAt = Date.now();
  const mergedClustersLog: MergedClusterLogEntry[] = [];

  // First, fold any draft that covers the same story as an already-
  // published recent card into that card's `sources` instead of creating a
  // new one.
  const existingRecent = existingCards.filter((c) => isWithinHours(c.published_at, CLUSTER_WINDOW_HOURS));
  const unmatchedDrafts: Draft[] = [];

  for (const draft of drafts) {
    const match = existingRecent.find((c) =>
      isSameStory(
        { headline: draft.candidate.title, gameLabel: draft.summary.game_label },
        { headline: c.headline, gameLabel: c.game_label }
      )
    );

    if (match) {
      const alreadyCredited = match.sources.some((s) => s.url === draft.candidate.link);
      if (!alreadyCredited) match.sources.push(toSource(draft));
      console.log(`  = Merged into existing card (+${draft.candidate.source.name}): "${match.headline}"`);
      mergedClustersLog.push({
        headline: match.headline,
        sources: match.sources.map((s) => s.name),
        mode: "matched-existing",
      });
      continue;
    }

    unmatchedDrafts.push(draft);
  }

  // Then greedily group the remaining this-run drafts among themselves.
  // Small N per run, so an O(n^2) pass is fine — not worth a smarter
  // clustering algorithm for this volume.
  const clusters: Draft[][] = [];
  const consumed = new Set<number>();
  for (let i = 0; i < unmatchedDrafts.length; i++) {
    if (consumed.has(i)) continue;
    const group = [unmatchedDrafts[i]];
    consumed.add(i);

    for (let j = i + 1; j < unmatchedDrafts.length; j++) {
      if (consumed.has(j)) continue;
      const matchesGroup = group.some((g) =>
        isSameStory(
          { headline: g.candidate.title, gameLabel: g.summary.game_label },
          { headline: unmatchedDrafts[j].candidate.title, gameLabel: unmatchedDrafts[j].summary.game_label }
        )
      );
      if (matchesGroup) {
        group.push(unmatchedDrafts[j]);
        consumed.add(j);
      }
    }

    clusters.push(group);
  }

  const usedSlugs = new Set(existingCards.map((c) => c.slug));
  const newStories: PendingStory[] = [];
  for (const unsorted of clusters) {
    const group = unsorted.sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt));
    if (group.length > 1) {
      console.log(`- Merging ${group.length} articles: ${group.map((d) => `"${d.candidate.title}"`).join("; ")}`);
      const merged = await mergeArticles(
        group.map((d) => ({ title: d.candidate.title, content: d.content, sourceName: d.candidate.source.name }))
      );
      if (merged.status === "ok") {
        newStories.push(buildPending(merged.card, merged.flags, group, usedSlugs));
        mergedClustersLog.push({
          headline: merged.card.headline,
          sources: group.map((d) => d.candidate.source.name),
          mode: "new-cluster",
        });
        continue;
      }
      console.error("  ! Merge failed: queueing the articles separately");
    }
    for (const draft of group) newStories.push(buildPending(draft.summary, draft.flags, [draft], usedSlugs));
  }

  return { newStories, mergedClustersLog, timingMs: Date.now() - startedAt };
}
