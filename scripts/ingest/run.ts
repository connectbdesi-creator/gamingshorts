// `pnpm ingest`: the whole pipeline in one process. The GitHub Actions workflow
// runs the same steps as fetch-candidates, classify-shard and merge-and-queue.
import { classifyCandidates } from "./lib/classify";
import { DEFAULT_MAX_NEW_PER_SOURCE } from "./lib/constants";
import { finishRun } from "./lib/finish-run";
import { gatherCandidates } from "./lib/gather";
import { SEEN_PATH, readJson } from "./lib/io";

async function run() {
  const seen = new Set(readJson<string[]>(SEEN_PATH, []));
  const { candidates } = await gatherCandidates(seen, DEFAULT_MAX_NEW_PER_SOURCE);
  console.log(`Found ${candidates.length} new article(s).\n`);

  const { drafts, skippedLog, processedItemIds } = await classifyCandidates(candidates);
  for (const id of processedItemIds) seen.add(id);
  await finishRun({ drafts, skipped: skippedLog, seen, candidateCount: candidates.length });
}

run().catch((err) => {
  console.error("Ingestion run failed:", err);
  process.exit(1);
});
