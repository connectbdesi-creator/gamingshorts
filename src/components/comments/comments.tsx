"use client";

import Giscus from "@giscus/react";
import { useTheme } from "next-themes";

const repo = process.env.NEXT_PUBLIC_GISCUS_REPO;
const repoId = process.env.NEXT_PUBLIC_GISCUS_REPO_ID;
const category = process.env.NEXT_PUBLIC_GISCUS_CATEGORY;
const categoryId = process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID;

/** Comments via Giscus. Shows nothing until all four settings exist (.env.example). */
export function Comments({ term }: { term: string }) {
  const { resolvedTheme } = useTheme();
  if (!repo || !repoId || !category || !categoryId) return null;

  return (
    <section id="comments" className="mt-10 scroll-mt-28">
      <h2 className="mb-4 text-lg font-semibold text-foreground">Comments</h2>
      <Giscus
        repo={repo as `${string}/${string}`}
        repoId={repoId}
        category={category}
        categoryId={categoryId}
        mapping="specific"
        term={term}
        reactionsEnabled="1"
        inputPosition="top"
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        lang="en"
      />
    </section>
  );
}
