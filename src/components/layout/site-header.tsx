import Link from "next/link";
import { AccountLink } from "@/components/community/account-link";
import { SiteLogo } from "@/components/layout/site-logo";
import { HeaderHeightObserver } from "@/components/layout/header-height-observer";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { PrimaryNav } from "@/components/layout/primary-nav";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PLATFORM_NAV } from "@/lib/nav";

export function SiteHeader() {
  return (
    <HeaderHeightObserver>
          <p className="bg-foreground px-4 py-2 text-center text-xs text-background">
            Private preview. Members and comments are samples, and what you change stays in this tab.
          </p>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <SiteLogo />

        <PrimaryNav />

        <div className="flex items-center gap-3">
          <AccountLink />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
      <nav aria-label="Platforms" className="hidden border-t border-border md:block">
        <div className="mx-auto flex max-w-6xl gap-6 px-4 text-xs font-semibold text-foreground-muted">
          {PLATFORM_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="py-2 hover:text-accent">
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </HeaderHeightObserver>
  );
}
