import Link from "next/link";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { SiteLogo } from "@/components/layout/site-logo";
import { SITE_OPERATOR } from "@/lib/legal";
import { FOOTER_NAV } from "@/lib/nav";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background-elevated">
      <div className="mx-auto grid w-full max-w-6xl gap-x-8 gap-y-10 px-4 py-12 lg:grid-cols-[1.3fr_3fr]">
        <div className="flex max-w-xs flex-col gap-3">
          <SiteLogo />
          <p className="text-sm leading-relaxed text-foreground-muted">
            The gaming news that matters, in 60 words or fewer, with a link to the original report.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
          {FOOTER_NAV.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-sm font-bold text-foreground">{title}</h2>
              <ul className="mt-2 text-sm text-foreground-muted">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} prefetch={false} className="inline-block py-1.5 hover:text-accent">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-border px-4 py-5 text-xs text-foreground-subtle">
        <p>
          © {new Date().getFullYear()} {SITE_OPERATOR}. All rights reserved. Game names and pictures belong to their owners.
        </p>
        <CookieSettingsButton />
      </div>
    </footer>
  );
}
