export default function Loading() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="h-8 w-56 rounded-xl skeleton-shimmer" />
      <div className="h-4 w-80 max-w-full rounded-lg skeleton-shimmer" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-36 rounded-2xl border border-border bg-surface p-6 space-y-3"
          >
            <div className="h-5 w-2/3 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-1/2 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-3/4 rounded-lg skeleton-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}
