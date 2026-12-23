import { Clock } from "lucide-react";
import { SiteLogo } from "@/components/layout/site-logo";
import { RelativeTime } from "@/components/format/relative-time";
import { HeaderHeightObserver } from "@/components/layout/header-height-observer";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { PrimaryNav } from "@/components/layout/primary-nav";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { getAllCards } from "@/lib/cards";

export function SiteHeader() {
  const latestStoryAt = getAllCards()[0]?.published_at;

  return (
    <HeaderHeightObserver>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <SiteLogo />

        <PrimaryNav />

        <div className="flex items-center gap-3">
          {latestStoryAt && (
            <span className="hidden items-center gap-1.5 text-xs text-foreground-subtle sm:flex"
            >
              <Clock className="size-3.5" />
              Latest story <RelativeTime dateStr={latestStoryAt} />
            </span>
          )}
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
    </HeaderHeightObserver>
  );
}
