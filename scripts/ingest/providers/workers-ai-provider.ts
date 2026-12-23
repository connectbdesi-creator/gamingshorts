import { toJsonModePrompt } from "../card-schema";
import type { ModelProvider } from "./types";

// https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/
const DEFAULT_MODEL = "@cf/openai/gpt-oss-120b";
const REQUEST_TIMEOUT_MS = 60_000;
// gpt-oss spends part of this on reasoning before it writes the answer.
const MAX_TOKENS = 1500;

export function isWorkersAiConfigured(): boolean {
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
}

/** Cloudflare Workers AI: much better summaries than a model small enough for a CI runner. */
export const workersAiProvider: ModelProvider = {
  name: "Workers AI",
  async callForCard(prompt) {
    const base = process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
    try {
      const res = await fetch(`${base}/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.WORKERS_AI_MODEL || DEFAULT_MODEL,
          messages: [{ role: "user", content: toJsonModePrompt(prompt) }],
          max_tokens: MAX_TOKENS,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        console.error(`  ! Workers AI error: HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
        return null;
      }
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content ?? "";
      // Models sometimes wrap the object in a code fence or a sentence.
      return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Record<string, unknown>;
    } catch (err) {
      console.error("  ! Workers AI request failed:", (err as Error).message);
      return null;
    }
  },
};
