// Cloudflare's free plan allows 20,000 files per deployment. Next writes about
// five prefetch files beside every story and game page. Links to those pages
// don't prefetch, so the files are dead weight: removing them leaves two files
// per page.
import fs from "node:fs";
import path from "node:path";

const FILE_LIMIT = 20_000;

for (const section of ["news", "game"]) {
  const dir = path.join("out", section);
  if (!fs.existsSync(dir)) continue;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) fs.rmSync(path.join(dir, entry.name), { recursive: true });
  }
}

const count = fs.readdirSync("out", { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length;
console.log(`Exported ${count} files (limit ${FILE_LIMIT}).`);
if (count > FILE_LIMIT) {
  console.error("Too many files for Cloudflare's free plan.");
  process.exit(1);
}
