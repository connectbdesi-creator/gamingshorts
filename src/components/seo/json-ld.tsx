/**
 * Structured data. Headlines come from outside feeds, so `<` must be escaped:
 * a headline containing `</script>` would otherwise close this tag and run as
 * code on the page.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
