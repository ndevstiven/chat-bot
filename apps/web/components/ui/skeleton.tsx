import { cn } from "@/lib/utils";

type SkeletonVariant = "default" | "text" | "avatar" | "card" | "line";

interface SkeletonProps {
  className?: string;
  variant?: SkeletonVariant;
}

export function Skeleton({ className, variant = "default" }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse bg-slate-200",
        variant === "default" && "rounded-md",
        variant === "text"    && "h-4 rounded w-full",
        variant === "line"    && "h-3.5 rounded w-3/4",
        variant === "avatar"  && "rounded-full",
        variant === "card"    && "rounded-lg",
        className
      )}
      aria-hidden="true"
    />
  );
}

/** Convenience: render N skeleton rows for a table/list */
export function SkeletonRows({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-2">
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" className="w-1/3" />
            <Skeleton variant="line" className="w-1/2" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
