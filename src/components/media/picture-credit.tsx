import { cn } from "@/lib/utils";

/** RAWG's terms ask for a link on every page that shows its pictures or data. The full credit is on the About page. */
export function PictureCredit({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-foreground-subtle", className)}>
      Game pictures:{" "}
      <a href="https://rawg.io/" target="_blank" rel="noopener" className="underline hover:text-foreground">RAWG</a>
    </p>
  );
}
