/** Shown on every leak and rumor. */
export function UnconfirmedNote() {
  return (
    <p className="mt-4 rounded-card border border-border bg-surface px-4 py-3 text-sm text-foreground-muted">
      <strong className="text-foreground">Unconfirmed.</strong> This is a leak or rumor. The companies involved have not
      confirmed it, and it may turn out to be wrong.
    </p>
  );
}
