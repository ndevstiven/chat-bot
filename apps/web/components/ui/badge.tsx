import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium leading-none transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[var(--color-primary-muted)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)]",
        secondary:
          "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-muted-foreground)]",
        success:
          "border-emerald-200 bg-[var(--color-success-subtle)] text-[var(--color-success)]",
        warning:
          "border-amber-200 bg-[var(--color-warning-subtle)] text-[var(--color-warning)]",
        destructive:
          "border-red-200 bg-[var(--color-destructive-subtle)] text-[var(--color-destructive)]",
        info:
          "border-blue-200 bg-[var(--color-info-subtle)] text-[var(--color-info)]",
        ghost:
          "border-transparent bg-transparent text-[var(--color-muted-foreground)]",
        /** @deprecated use destructive */
        danger:
          "border-red-200 bg-[var(--color-destructive-subtle)] text-[var(--color-destructive)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
