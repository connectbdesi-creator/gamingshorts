import {
  buildMergePrompt,
  buildPrompt,
  isValidCategory,
  sanitizePlatformTags,
  truncateToWordLimit,
  type SummarizedArticle,
  type SummarizeOutcome,
} from "./card-schema";
import { findCopiedRun, isSameHeadline } from "./lib/copy-check";
import { ollamaProvider } from "./providers/ollama-provider";
import { isWorkersAiConfigured, workersAiProvider } from "./providers/workers-ai-provider";
import { isClearlyNotGaming, isNotNews } from "./relevance";
import { MAX_SUMMARY_WORDS, countWords } from "@/types/card";

const provider = isWorkersAiConfigured() ? workersAiProvider : ollamaProvider;
const MAX_ATTEMPTS = 2;

function skipReason(raw: Record<string, unknown>): string {
  const status = raw.status === "needs_review" ? "needs_review" : "skip";
  const detail = typeof raw.reason === "string" && raw.reason.trim() ? raw.reason.trim() : "no reason given";
  return `${status}: ${detail}`;
}

// Ollama occasionally emits the literal string "null" instead of a real
// JSON null for an optional field — a small-model JSON-mode quirk, not
// something the prompt wording alone reliably prevents. Taking it at face
// value produced game_label: "null" on several cards, which slugified to
// an actual /game/null page.
function normalizeNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return !trimmed || trimmed.toLowerCase() === "null" ? null : trimmed;
}

function isBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim() === "";
}

function toSummarizedArticle(raw: Record<string, unknown>): SummarizedArticle {
  return {
    headline: String(raw.headline ?? ""),
    summary: String(raw.summary ?? ""),
    category: raw.category as SummarizedArticle["category"],
    platform_tags: sanitizePlatformTags(raw.platform_tags),
    hype_signal: typeof raw.hype_signal === "number" ? raw.hype_signal : null,
    game_label: normalizeNullableString(raw.game_label),
  };
}

interface SourceArticle {
  title: string;
  content: string;
  sourceName: string;
}

const COPIED_FLAG = "Wording is too close to the source";
const HEADLINE_FLAG = "Headline repeats the source's headline";

/**
 * Asks the model for a card, retrying once with feedback if it runs long or
 * copies the source. Problems that survive the retry become flags, which block
 * approval until someone rewrites the story (see scripts/review.ts).
 */
async function draftCard(
  makePrompt: (feedback?: string) => string,
  articles: SourceArticle[]
): Promise<SummarizeOutcome> {
  let feedback: string | undefined;
  let best: { card: SummarizedArticle; flags: string[] } | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const raw = await provider.callForCard(makePrompt(feedback));
    if (!raw) break;
    if (raw.status === "skip" || raw.status === "needs_review") {
      return { status: "skipped", reason: skipReason(raw) };
    }
    if (raw.status !== "publish" || !isValidCategory(raw.category) || isBlank(raw.headline) || isBlank(raw.summary)) {
      console.error(`  ! ${provider.name} returned an unusable answer`);
      continue;
    }

    const card = toSummarizedArticle(raw);
    const problems: string[] = [];
    const flags: string[] = [];
    if (countWords(card.summary) > MAX_SUMMARY_WORDS) {
      problems.push(`The summary was ${countWords(card.summary)} words; the limit is ${MAX_SUMMARY_WORDS}.`);
    }
    const copied = findCopiedRun(card.summary, articles.flatMap((a) => [a.title, a.content]));
    if (copied) {
      flags.push(COPIED_FLAG);
      problems.push(`The summary copied "${copied}" from the article.`);
    }
    if (articles.some((a) => isSameHeadline(card.headline, a.title))) {
      flags.push(HEADLINE_FLAG);
      problems.push("The headline repeats the original.");
    }

    if (!best || flags.length <= best.flags.length) best = { card, flags };
    if (problems.length === 0) break;
    feedback = `Your previous answer had problems. ${problems.join(" ")} Fix them.`;
  }

  if (!best) return { status: "failed" };
  best.card.summary = truncateToWordLimit(best.card.summary, MAX_SUMMARY_WORDS);
  return { status: "ok", ...best };
}

export async function summarizeArticle(article: SourceArticle): Promise<SummarizeOutcome> {
  if (isClearlyNotGaming(article)) return { status: "skipped", reason: "skip: not about games" };
  if (isNotNews(article.title)) return { status: "skipped", reason: "skip: guide, deal or list" };
  return draftCard((feedback) => buildPrompt(article, feedback), [article]);
}

/** One card for several articles that already passed summarizeArticle. */
export async function mergeArticles(articles: SourceArticle[]): Promise<SummarizeOutcome> {
  return draftCard((feedback) => buildMergePrompt(articles, feedback), articles);
}
