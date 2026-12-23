import type { SummarizedArticle } from "../card-schema";
import type { RssSource } from "../sources";

export type FeedItem = {
  link?: string;
  title?: string;
  contentSnippet?: string;
  content?: string;
  summary?: string;
  isoDate?: string;
  pubDate?: string;
};

export interface Candidate {
  source: RssSource;
  item: FeedItem;
  title: string;
  link: string;
  itemId: string;
}

/** A candidate that survived classification, with its draft (single-source)
 * summary — either becomes its own card, or gets folded into a cluster. */
export interface Draft {
  candidate: Candidate;
  summary: SummarizedArticle;
  /** Problems a reviewer has to fix before this can be published. */
  flags: string[];
  content: string;
  publishedAt: string;
}

export interface SkippedLogEntry {
  source: string;
  title: string;
  reason: string;
}

export interface MergedClusterLogEntry {
  headline: string;
  sources: string[];
  mode: "new-cluster" | "matched-existing";
}
