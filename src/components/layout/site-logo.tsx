import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** The site name with its second word ("Shorts") in the accent colour. */
export function SiteLogo() {
  const [, first, second] = /^(.[^A-Z]*)(.*)$/.exec(SITE_NAME)!;
  return (
    <Link href="/" className="text-lg font-bold tracking-tight text-foreground">
      {first}
      <span className="text-accent">{second}</span>
    </Link>
  );
}
