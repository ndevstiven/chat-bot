import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: {
    value: string;
    positive: boolean;
  };
  icon?: LucideIcon;
  loading?: boolean;
  className?: string;
}

export function MetricCard({ title, value, change, icon: Icon, loading = false, className }: MetricCardProps) {
  if (loading) {
    return (
      <Card className={cn("p-5", className)}>
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="size-10 rounded-lg" />
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("p-5", className)}>
      <CardContent className="p-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
            {change && (
              <div
                className={cn(
                  "mt-1.5 flex items-center gap-1 text-xs font-medium",
                  change.positive ? "text-emerald-600" : "text-red-500"
                )}
              >
                {change.positive ? (
                  <TrendingUp className="size-3" aria-hidden="true" />
                ) : (
                  <TrendingDown className="size-3" aria-hidden="true" />
                )}
                <span>{change.value}</span>
              </div>
            )}
          </div>
          {Icon && (
            <div className="shrink-0 rounded-lg bg-indigo-50 p-2.5">
              <Icon className="size-5 text-indigo-600" aria-hidden="true" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
