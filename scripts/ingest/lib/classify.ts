import { summarizeArticle } from "../summarize";
import type { Candidate, Draft, SkippedLogEntry } from "./types";

// Feed excerpts are mostly shorter than this; a few outlets send whole articles.
const MAX_CONTENT_CHARS = 1500;

// Stop before the CI job's own time limit, which would discard finished work.
// Articles not reached are left unseen, so the next run picks them up.
const DEFAULT_SHARD_DEADLINE_MS = 12 * 60 * 1000;
// This many failures in a row means the model is down.
const MAX_CONSECUTIVE_FAILURES = 3;

export interface ClassifyResult {
  drafts: Draft[];
  skippedLog: SkippedLogEntry[];
  /** Articles that got an answer, and so should not be tried again. */
  processedItemIds: string[];
  /** Articles left for the next run. */
  unprocessed: number;
  timingMs: number;
}

/**
 * Classifies + draft-summarizes a slice of candidates (see
 * classify-shard.ts — this is what each parallel matrix job runs on its
 * own portion of the full candidate list). Clustering happens later, once
 * every shard's drafts are back together (see lib/cluster.ts) — a story
 * split across two shards has to be visible to the same clustering pass to
 * be caught, which per-shard classification alone can't do.
 */
export async function classifyCandidates(
  candidates: Candidate[],
  deadlineMs: number = DEFAULT_SHARD_DEADLINE_MS
): Promise<ClassifyResult> {
  const startedAt = Date.now();
  const drafts: Draft[] = [];
  const skippedLog: SkippedLogEntry[] = [];
  const processedItemIds: string[] = [];
  let consecutiveFailures = 0;

  for (const candidate of candidates) {
    if (Date.now() - startedAt >= deadlineMs) {
      console.error("  ! Out of time: leaving the rest for the next run.");
      break;
    }
    if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      console.error("  ! The model is not answering: leaving the rest for the next run.");
      break;
    }

    // Feeds can send these fields as empty strings, so take the first with text.
    const { contentSnippet, content: html, summary, isoDate, pubDate } = candidate.item;
    const content = ([contentSnippet, html, summary].find((v) => v?.trim()) ?? candidate.title).slice(
      0,
      MAX_CONTENT_CHARS
    );

    console.log(`- Drafting "${candidate.title}" (${candidate.source.name})`);
    const outcome = await summarizeArticle({ title: candidate.title, content, sourceName: candidate.source.name });
    if (outcome.status === "failed") {
      consecutiveFailures++;
      continue;
    }
    consecutiveFailures = 0;
    processedItemIds.push(candidate.itemId);

    if (outcome.status === "skipped") {
      console.log(`  = Skipped (${outcome.reason})`);
      skippedLog.push({ source: candidate.source.name, title: candidate.title, reason: outcome.reason });
      continue;
    }

    drafts.push({
      candidate,
      summary: outcome.card,
      flags: outcome.flags,
      content,
      publishedAt: new Date(isoDate ?? pubDate ?? Date.now()).toISOString(),
    });
  }

  return {
    drafts,
    skippedLog,
    processedItemIds,
    unprocessed: candidates.length - processedItemIds.length,
    timingMs: Date.now() - startedAt,
  };
}
