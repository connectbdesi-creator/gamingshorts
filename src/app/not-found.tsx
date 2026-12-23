import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/card-grid";
import { getAllCards } from "@/lib/cards";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="headline text-4xl text-foreground">This page doesn’t exist</h1>
      <p className="mt-2 text-foreground-muted">
        The address may be mistyped. Go to the{" "}
        <Link href="/" className="font-medium text-accent hover:text-accent-hover">homepage</Link> or read the latest.
      </p>
      <h2 className="headline mb-4 mt-10 text-2xl text-foreground">Latest news</h2>
      <CardGrid cards={getAllCards().slice(0, 3)} />
    </div>
  );
}
