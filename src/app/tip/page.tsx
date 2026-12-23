import type { Metadata } from "next";
import { TipForm } from "@/components/community/tip-form";
import { JsonLd } from "@/components/seo/json-ld";
import { pageSchema } from "@/lib/schema";
import { pageMetadata, SITE_NAME } from "@/lib/site";

const TITLE = "Send Gaming News or a Leak";
const DESCRIPTION = `Spotted gaming news or a leak? Send it to ${SITE_NAME} and get credit on your profile when it's published.`;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/tip" });

export default function TipPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <JsonLd data={pageSchema({ name: TITLE, description: DESCRIPTION, pathname: "/tip" })} />
      <h1 className="headline text-4xl text-foreground">Send news or a leak</h1>
      <p className="mb-8 mt-2 text-foreground-muted">
        We check every tip before anything is published. If yours becomes a story, your profile gets the credit and 10
        points. Send words and a link only: we don&apos;t take stolen files or leaked footage, and please don&apos;t
        share private details about anyone.
      </p>
      <TipForm />
    </div>
  );
}
