import { createHash } from "node:crypto";
import { kebabCase } from "@/lib/game-names";

export function hashId(input: string): string {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

/** A headline's URL slug, with a number added only if the plain one is taken. */
export function slugify(headline: string, existingSlugs: Set<string>): string {
  const base = kebabCase(headline) || "story";
  if (!existingSlugs.has(base)) return base;

  let n = 2;
  while (existingSlugs.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
