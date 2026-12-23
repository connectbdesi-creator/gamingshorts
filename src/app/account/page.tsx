import type { Metadata } from "next";
import { Account } from "@/components/community/account";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="headline mb-6 text-4xl text-foreground">Your account</h1>
      <Account />
    </div>
  );
}
