export default function FullScreenLoader() {
  return (
    <div role="status" aria-live="polite" className="grid min-h-full place-items-center">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-line border-t-brand" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
