"use client";

import { useEffect, useRef, useState } from "react";

/** A titled section of a story or game page whose content loads only when the reader scrolls near it. */
export function LazySection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "600px" }
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} id={id} aria-labelledby={`${id}-title`} className="mt-14 max-w-3xl scroll-mt-28">
      <h2 id={`${id}-title`} className="headline mb-4 text-2xl text-foreground">{title}</h2>
      {near && children}
    </section>
  );
}
