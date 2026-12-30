// Outlets write the same game several ways ("GTA 6", "Grand Theft Auto VI").
// Everything here exists so that all of them end up on one /game page.

const ABBREVIATIONS: [RegExp, string][] = [
  [/\bgta\b/g, "grand theft auto"],
  [/\bcod\b/g, "call of duty"],
  [/\bmgs\b/g, "metal gear solid"],
  [/\bff(?=\s*(?:\d|[ivx]+\b))/g, "final fantasy "],
  [/\bbotw\b/g, "breath of the wild"],
  [/\btotk\b/g, "tears of the kingdom"],
];

// "x" and "i" are left alone: "Mega Man X" and "I Am Your Beast" are not numbered.
const ROMAN_NUMERALS: Record<string, string> = {
  ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9",
  xi: "11", xii: "12", xiii: "13", xiv: "14", xv: "15", xvi: "16",
};

/** Official spelling, used in place of whatever the outlet wrote. */
const OFFICIAL_LABELS: Record<string, string> = {
  "grand-theft-auto-6": "Grand Theft Auto VI",
  "grand-theft-auto-5": "Grand Theft Auto V",
};

export function expandAbbreviations(text: string): string {
  let expanded = text.toLowerCase();
  for (const [pattern, replacement] of ABBREVIATIONS) expanded = expanded.replace(pattern, replacement);
  return expanded;
}

export function kebabCase(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    // Letters that normalize() leaves whole.
    .replace(/ł/g, "l")
    .replace(/ø/g, "o")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    // At most 70 characters, cut at the end of a word.
    .replace(/^(.{1,70})(?:-.*)?$/, "$1")
    .slice(0, 70)
    .replace(/^-+|-+$/g, "");
}

/** The one slug for a game, however its name was written. */
export function gameSlug(label: string): string {
  return kebabCase(expandAbbreviations(label))
    .split("-")
    .map((word, i) => (i > 0 ? (ROMAN_NUMERALS[word] ?? word) : word))
    .join("-");
}

export function gameLabel(label: string): string {
  return OFFICIAL_LABELS[gameSlug(label)] ?? label.trim();
}
