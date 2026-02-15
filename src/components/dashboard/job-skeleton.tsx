export function JobSkeleton() {
  return (
    <div
      className="animate-pulse rounded-2xl border border-white/25 p-5"
      style={{
        background: "var(--glass-bg)",
        backdropFilter: "blur(var(--glass-blur))",
        boxShadow: "var(--glass-shadow)",
      }}
    >
      <div className="mb-3 flex items-start justify-between">
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 rounded bg-foreground/10" />
          <div className="h-3 w-1/2 rounded bg-foreground/5" />
        </div>
        <div className="h-12 w-12 rounded-full bg-foreground/10" />
      </div>
      <div className="mb-3 flex gap-2">
        <div className="h-5 w-20 rounded-full bg-foreground/5" />
        <div className="h-5 w-24 rounded-full bg-foreground/5" />
        <div className="h-5 w-16 rounded-full bg-foreground/5" />
      </div>
      <div className="space-y-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-foreground/5" />
            <div className="h-3 flex-1 rounded bg-foreground/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
