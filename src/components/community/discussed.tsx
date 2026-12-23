"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageActions } from "@/components/community/page-actions";
import { api } from "@/lib/community";
import type { DiscussedPage } from "@/types/community";

/** The stories and games with the most comments this week. Shows nothing until there are some. */
export function Discussed() {
  const [pages, setPages] = useState<DiscussedPage[]>([]);

  useEffect(() => {
    let current = true;
    api<{ pages: DiscussedPage[] }>("/discussed")
      .then((data) => current && setPages(data.pages))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  if (pages.length === 0) return null;

  return (
    <section aria-labelledby="discussed" className="mt-12">
      <h2 id="discussed" className="headline text-2xl text-foreground">Most discussed this week</h2>
      <ul className="mt-4 grid gap-x-12 border-t border-border lg:grid-cols-2">
        {pages.map((p) => (
          <li key={p.page} className="border-b border-border py-3">
            <Link href={p.page} prefetch={false} className="headline inline-block py-1 text-xl text-foreground hover:text-accent">{p.title}</Link>
            <PageActions page={p.page} className="mt-1" />
          </li>
        ))}
      </ul>
    </section>
  );
}
