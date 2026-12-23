import type { Metadata } from "next";
import { Moderation } from "@/components/community/moderation";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

export default function ModerationPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="headline mb-6 text-4xl text-foreground">Moderation</h1>
      <Moderation />
    </div>
  );
}
