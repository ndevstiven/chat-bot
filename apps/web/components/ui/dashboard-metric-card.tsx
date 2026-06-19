"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type TrendType = "up" | "down" | "neutral";

export interface DashboardMetricCardProps {
  value: string | number;
  title: string;
  icon?: React.ElementType;
  trendChange?: string;
  trendType?: TrendType;
  className?: string;
  loading?: boolean;
}

export function DashboardMetricCard({
  value,
  title,
  icon: IconComponent,
  trendChange,
  trendType = "neutral",
  className,
  loading,
}: DashboardMetricCardProps) {
  const TrendIcon =
    trendType === "up" ? ArrowUp : trendType === "down" ? ArrowDown : Minus;

  const trendColorClass =
    trendType === "up"
      ? "text-green-600"
      : trendType === "down"
      ? "text-red-600"
      : "text-slate-400";

  return (
    <motion.div
      whileHover={{
        y: -4,
        boxShadow:
          "0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.06)",
      }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className={cn("cursor-pointer rounded-xl", className)}
    >
      <Card className="h-full border-slate-200 transition-colors duration-200 hover:border-indigo-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {title}
          </CardTitle>
          {IconComponent && (
            <div className="rounded-lg bg-slate-50 p-2">
              <IconComponent className="size-4 text-indigo-500" aria-hidden="true" />
            </div>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded bg-slate-100" />
          ) : (
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {value}
            </div>
          )}
          {trendChange && !loading && (
            <p className={cn("mt-1 flex items-center gap-1 text-xs font-medium", trendColorClass)}>
              <TrendIcon className="size-3" aria-hidden="true" />
              {trendChange}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
