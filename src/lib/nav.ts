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

export const FOOTER_EXPLORE_NAV = [
  { href: "/trending", label: "Trending" },
  { href: "/release-calendar", label: "Release dates" },
  { href: "/archive", label: "All stories" },
  { href: "/tip", label: "Send news or a leak" },
] as const;

export const FOOTER_LEGAL_NAV = [
  { href: "/about", label: "About Us" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/contact", label: "Contact Us" },
] as const;
