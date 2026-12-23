// Guards against republishing an outlet's own wording.

/** This many words in a row shared with the source counts as copying. */
const MAX_SHARED_RUN = 7;

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** The first run of words copied from any source, or null if there is none. */
export function findCopiedRun(text: string, sources: string[]): string | null {
  const own = words(text);
  const haystacks = sources.map((s) => ` ${words(s).join(" ")} `);
  for (let i = 0; i + MAX_SHARED_RUN <= own.length; i++) {
    const run = own.slice(i, i + MAX_SHARED_RUN).join(" ");
    if (haystacks.some((h) => h.includes(` ${run} `))) return run;
  }
  return null;
}

export function isSameHeadline(a: string, b: string): boolean {
  return words(a).join(" ") === words(b).join(" ");
}
