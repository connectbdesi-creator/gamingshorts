/** Shown on stories the old automatic pipeline published without review. */
export function UncheckedNote() {
  return (
    <p className="mt-4 rounded-card border border-border bg-surface px-4 py-3 text-sm text-foreground-muted">
      This older summary was written automatically and was never checked against the original
      report. Please rely on the report linked below.
    </p>
  );
}
