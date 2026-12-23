import type { Metadata } from "next";
import { Suspense } from "react";
import { MemberProfile } from "@/components/community/member-profile";

export const metadata: Metadata = { title: "Member profile", robots: { index: false } };

export default function MemberPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense>
        <MemberProfile />
      </Suspense>
    </div>
  );
}
