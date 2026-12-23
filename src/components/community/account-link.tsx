"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/community/avatar";
import { useSession } from "@/lib/community";

/** Header button: the member's profile, or the sign-in page. */
export function AccountLink() {
  const { me } = useSession({ onlyIfReturning: true });
  if (me) {
    return (
      <Link href={`/member?id=${me.id}`} prefetch={false} aria-label="Your profile">
        <Avatar member={me} size="sm" />
      </Link>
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
