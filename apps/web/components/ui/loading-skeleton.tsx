/**
 * Page-level loading skeleton patterns for dashboard modules.
 * Each variant matches the approximate layout of its target page
 * so the page doesn't shift when content arrives (HU-P3-017).
 */
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
}

/** 4-column KPI card row */
export function KpiSkeleton({ className }: Props) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4",
        className
      )}
      aria-hidden="true"
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-[var(--color-border)] bg-white p-5"
        >
          <div className="flex items-start justify-between mb-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
          <Skeleton className="h-7 w-16 mb-1" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Generic table skeleton */
export function TableSkeleton({ rows = 8, columns = 5, className }: Props & { rows?: number; columns?: number }) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--color-border)] bg-white overflow-hidden",
        className
      )}
      aria-hidden="true"
    >
      {/* Header row */}
      <div className="flex items-center gap-4 border-b border-[var(--color-border)] px-4 py-3">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className={`h-3 ${i === 0 ? "w-32" : "flex-1"}`} />
        ))}
      </div>
      {/* Data rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 border-b border-[var(--color-border)] px-4 py-3 last:border-0"
        >
          {Array.from({ length: columns }).map((_, j) => (
            <Skeleton
              key={j}
              className={cn(
                "h-4",
                j === 0 ? "w-36" : j === columns - 1 ? "w-16 rounded-full" : "flex-1"
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Conversation list skeleton */
export function ConversationListSkeleton({ rows = 6, className }: Props & { rows?: number }) {
  return (
    <div className={cn("space-y-0", className)} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-start gap-3 border-b border-[var(--color-border)] px-3 py-3"
        >
          <Skeleton className="h-9 w-9 rounded-full shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Chat messages skeleton */
export function ChatSkeleton({ className }: Props) {
  return (
    <div className={cn("space-y-4 p-4", className)} aria-hidden="true">
      {[false, true, false, false, true].map((self, i) => (
        <div
          key={i}
          className={cn("flex", self ? "justify-end" : "justify-start")}
        >
          {!self && <Skeleton className="mr-2 h-7 w-7 rounded-full shrink-0" />}
          <div className={cn("space-y-1.5", self ? "items-end" : "items-start", "flex flex-col")}>
            <Skeleton
              className={cn(
                "h-10 rounded-2xl",
                self ? "w-48 rounded-tr-none" : "w-56 rounded-tl-none"
              )}
            />
            <Skeleton className="h-2.5 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Card grid skeleton (for dashboard panels) */
export function CardGridSkeleton({ cards = 3, className }: Props & { cards?: number }) {
  return (
    <div className={cn("grid gap-4", cards === 2 ? "grid-cols-2" : "grid-cols-3", className)}>
      {Array.from({ length: cards }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-[var(--color-border)] bg-white p-4 space-y-3"
        >
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}
