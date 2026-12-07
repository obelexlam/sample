/** Placeholder shown while there is nothing to display yet. */
export default function LoadingState() {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="sr-only">Loading weather…</span>
      <div className="skeleton skeleton--hero" />
      <div className="skeleton skeleton--card" />
      <div className="skeleton skeleton--card skeleton--tall" />
    </div>
  );
}
