export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
      <div className="w-full max-w-md space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-2xl bg-[var(--accent-soft)]" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-32 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
            <div className="h-2.5 w-48 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-2.5 w-full animate-pulse rounded-full bg-[var(--bg-elevated)]" />
          <div className="h-2.5 w-5/6 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
          <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
        </div>
        <p className="pt-1 text-center text-[11px] text-[var(--text-muted)]">
          Đang tải không gian học tập KronoFlow...
        </p>
      </div>
    </div>
  );
}
