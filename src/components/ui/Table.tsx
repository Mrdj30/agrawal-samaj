import * as React from "react";
import { cn } from "@/lib/utils";

/* ---------- Responsive Data Table Container ---------- */
export function TableContainer({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border bg-surface",
        className
      )}
    >
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function DataTable({
  className,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <table
      className={cn("w-full border-collapse text-start text-[16px]", className)}
      {...props}
    />
  );
}

export function TableHead({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn("bg-tint border-b border-tint-border", className)}
      {...props}
    />
  );
}

export function TableBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={cn("divide-y divide-border bg-surface", className)} {...props} />
  );
}

export function TableRow({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("transition-colors hover:bg-canvas/70", className)}
      {...props}
    />
  );
}

export function TableHeaderCell({
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "px-6 py-4 text-[14px] font-semibold text-primary whitespace-nowrap",
        className
      )}
      {...props}
    />
  );
}

export function TableCell({
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn("px-6 py-4 text-[14px] text-ink align-middle leading-[1.6]", className)}
      {...props}
    />
  );
}

interface TablePaginationProps {
  summary: string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}

function buildCompactPages(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const set = new Set<number>([1, totalPages, currentPage]);
  if (currentPage - 1 >= 1) set.add(currentPage - 1);
  if (currentPage + 1 <= totalPages) set.add(currentPage + 1);
  if (currentPage <= 3) {
    set.add(2);
    set.add(3);
  }
  if (currentPage >= totalPages - 2) {
    set.add(totalPages - 1);
    set.add(totalPages - 2);
  }

  const sorted = Array.from(set).sort((a, b) => a - b);
  const result: Array<number | "ellipsis"> = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(sorted[i]);
  }
  return result;
}

export function TablePagination({
  summary,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
}: TablePaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  const safeCurrent = Math.min(safeTotal, Math.max(1, currentPage));
  const items = buildCompactPages(safeCurrent, safeTotal);

  const go = (page: number) => {
    const next = Math.min(safeTotal, Math.max(1, page));
    if (next === safeCurrent) return;
    onPageChange?.(next);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:flex-nowrap sm:items-center sm:justify-between gap-3 px-1 py-4 text-[14px] text-muted">
      <span className="whitespace-nowrap tabular-nums">{summary}</span>

      {/* Desktop / tablet compact pagination */}
      <nav
        aria-label="Pagination"
        className="hidden sm:flex items-center gap-1 whitespace-nowrap shrink-0"
      >
        <button
          type="button"
          onClick={() => go(safeCurrent - 1)}
          disabled={safeCurrent <= 1}
          className="h-9 rounded-lg border border-border bg-surface px-3 font-medium text-ink hover:bg-tint hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          Previous
        </button>
        {items.map((item, idx) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 text-muted select-none"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => go(item)}
              aria-current={item === safeCurrent ? "page" : undefined}
              className={cn(
                "h-9 min-w-[36px] rounded-lg px-2 font-medium tabular-nums transition-colors cursor-pointer",
                item === safeCurrent
                  ? "bg-primary text-white"
                  : "text-ink hover:bg-tint hover:text-primary"
              )}
            >
              {item}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => go(safeCurrent + 1)}
          disabled={safeCurrent >= safeTotal}
          className="h-9 rounded-lg border border-border bg-surface px-3 font-medium text-ink hover:bg-tint hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          Next
        </button>
      </nav>

      {/* Phone compact pagination */}
      <nav
        aria-label="Mobile pagination"
        className="flex sm:hidden items-center justify-between gap-2"
      >
        <button
          type="button"
          onClick={() => go(safeCurrent - 1)}
          disabled={safeCurrent <= 1}
          className="min-h-[44px] rounded-lg border border-border bg-surface px-3.5 font-medium text-ink hover:bg-tint disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>
        <span className="text-[14px] font-medium text-ink tabular-nums whitespace-nowrap">
          Page {safeCurrent} of {safeTotal}
        </span>
        <button
          type="button"
          onClick={() => go(safeCurrent + 1)}
          disabled={safeCurrent >= safeTotal}
          className="min-h-[44px] rounded-lg border border-border bg-surface px-3.5 font-medium text-ink hover:bg-tint disabled:opacity-40 cursor-pointer"
        >
          Next
        </button>
      </nav>
    </div>
  );
}
