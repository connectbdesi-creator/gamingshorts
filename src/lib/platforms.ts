/** `title` heads the platform page and its search result. */
export const PLATFORMS = [
  { slug: "pc", label: "PC", title: "PC Gaming News" },
  { slug: "playstation", label: "PlayStation", title: "PlayStation News" },
  { slug: "xbox", label: "Xbox", title: "Xbox News" },
  { slug: "switch", label: "Switch / Switch 2", title: "Nintendo Switch News" },
  { slug: "mobile", label: "Mobile", title: "Mobile Gaming News" },
  { slug: "vr", label: "VR", title: "VR Gaming News" },
] as const;

export type PlatformSlug = (typeof PLATFORMS)[number]["slug"];

export function getPlatform(slug: string) {
  return PLATFORMS.find((p) => p.slug === slug);
}
