// Job 3 of .github/workflows/ingest.yml: joins the classify-shard results and
// queues the stories for review.
import fs from "node:fs";
import path from "node:path";
import type { ClassifyResult } from "./lib/classify";
import { finishRun } from "./lib/finish-run";
import { CANDIDATES_PATH, DATA_TMP_DIR, readJson } from "./lib/io";

async function main() {
  const { baseSeen, candidates } = readJson<{ baseSeen: string[]; candidates: unknown[] }>(CANDIDATES_PATH, {
    baseSeen: [],
    candidates: [],
  });
  const shards = fs
    .readdirSync(DATA_TMP_DIR)
    .filter((f) => /^shard-\d+\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(DATA_TMP_DIR, f), "utf8")) as ClassifyResult);

  await finishRun({
    drafts: shards.flatMap((s) => s.drafts),
    skipped: shards.flatMap((s) => s.skippedLog),
    seen: new Set([...baseSeen, ...shards.flatMap((s) => s.processedItemIds)]),
    candidateCount: candidates.length,
  });
}

main().catch((err) => {
  console.error("merge-and-queue failed:", err);
  process.exit(1);
});
