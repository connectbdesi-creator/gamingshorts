export const PRIMARY_NAV = [
  { href: "/news", label: "News" },
  { href: "/category/upcoming", label: "Upcoming" },
  { href: "/category/leaks", label: "Leaks" },
  { href: "/category/releases", label: "Releases" },
  { href: "/category/reviews", label: "Reviews" },
  { href: "/community", label: "Community" },
] as const;

export const PLATFORM_NAV = [
  { href: "/platform/pc", label: "PC" },
  { href: "/platform/playstation", label: "PlayStation" },
  { href: "/platform/xbox", label: "Xbox" },
  { href: "/platform/switch", label: "Nintendo" },
  { href: "/platform/mobile", label: "Mobile" },
  { href: "/platform/vr", label: "VR" },
] as const;

/** Six links a column, so the footer stays even. */
export const FOOTER_NAV = [
  {
    title: "News",
    links: [
      { href: "/news", label: "Latest" },
      { href: "/trending", label: "Trending" },
      { href: "/category/upcoming", label: "Upcoming" },
      { href: "/category/leaks", label: "Leaks" },
      { href: "/category/releases", label: "Out now" },
      { href: "/category/reviews", label: "Reviews" },
    ],
  },
  { title: "Platforms", links: PLATFORM_NAV },
  {
    title: "Community",
    links: [
      { href: "/community", label: "Top commenters" },
      { href: "/tip", label: "Send news or a leak" },
      { href: "/notifications", label: "Notifications" },
      { href: "/account", label: "Your account" },
      { href: "/release-calendar", label: "Release calendar" },
      { href: "/archive", label: "All stories" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/app", label: "Get the app" },
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact us" },
      { href: "/privacy-policy", label: "Privacy policy" },
      { href: "/terms", label: "Terms" },
    ],
  },
] as const;
