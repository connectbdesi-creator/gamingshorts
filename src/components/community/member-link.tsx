import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import type { Member } from "@/types/community";

export function MemberLink({ member }: { member: Member }) {
  return (
    <>
      <Link href={`/member?id=${member.id}`} prefetch={false} className="font-bold text-foreground hover:text-accent">
        {member.name}
      </Link>
      {member.staff && (
        <span className="ml-1.5 rounded-chip bg-accent px-1.5 py-0.5 text-xs font-bold text-accent-foreground">
          {member.ai ? "AI moderator" : `${SITE_NAME} team`}
        </span>
      )}
    </>
  );
}
