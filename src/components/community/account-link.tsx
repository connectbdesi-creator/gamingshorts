"use client";

import { Bell, UserRound } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/community/avatar";
import { useSession } from "@/lib/community";

/** Header buttons: the member's notifications and profile, or the sign-in page. */
export function AccountLink() {
  const { me } = useSession({ onlyIfReturning: true });
  if (me) {
    return (
      <>
        <Link
          href="/notifications"
          prefetch={false}
          aria-label={me.unread > 0 ? `Notifications, ${me.unread} new` : "Notifications"}
          className="relative flex size-9 items-center justify-center rounded-full border border-border bg-surface text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          <Bell className="size-4" />
          {me.unread > 0 && (
            <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-accent px-1 text-center text-xs font-bold leading-5 text-accent-foreground">
              {Math.min(me.unread, 99)}
            </span>
          )}
        </Link>
        <Link href={`/member?id=${me.id}`} prefetch={false} aria-label="Your profile">
          <Avatar member={me} size="sm" />
        </Link>
      </>
    );
  }
  return (
    <Link
      href="/account"
      aria-label="Sign in"
      className="flex size-9 items-center justify-center rounded-full border border-border bg-surface text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
    >
      <UserRound className="size-4" />
    </Link>
  );
}
