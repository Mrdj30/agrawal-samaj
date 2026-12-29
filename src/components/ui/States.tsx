import * as React from "react";
import { Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

/* ---------- Empty State (Matches /design/02 Family directory empty state) ---------- */
interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-14 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-primary">
        {icon ?? <Search className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="text-[18px] font-bold tracking-[-0.01em] text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-[14px] text-muted leading-relaxed">
        {description}
      </p>
      {actionLabel ? (
        <Button
          variant="primary"
          size="md"
          onClick={onAction}
          className="mt-6"
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

/* ---------- Loading State (Matches /design/02 Family directory loading state) ---------- */
interface LoadingStateProps {
  label?: string;
  rows?: number;
  className?: string;
}

export function LoadingState({
  label = "Loading families...",
  rows = 4,
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-6",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="mb-6 flex items-center gap-2.5 text-[14px] font-medium text-muted">
        <Loader2
          className="h-4 w-4 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>{label}</span>
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="grid grid-cols-12 items-center gap-4 border-t border-border/60 pt-4 first:border-t-0 first:pt-0"
          >
            <div className="col-span-4 h-4 rounded-md skeleton-shimmer" />
            <div className="col-span-3 h-4 rounded-md skeleton-shimmer" />
            <div className="col-span-2 h-4 rounded-md skeleton-shimmer" />
            <div className="col-span-3 h-4 rounded-md skeleton-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Card Skeleton ---------- */
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-6 flex flex-col gap-3",
        className
      )}
      aria-hidden="true"
    >
      <div className="h-3 w-20 rounded-md skeleton-shimmer" />
      <div className="h-6 w-2/3 rounded-md skeleton-shimmer" />
      <div className="h-4 w-full rounded-md skeleton-shimmer" />
      <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
    </div>
  );
}
