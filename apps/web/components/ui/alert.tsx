import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative flex gap-3 rounded-lg border p-4",
  {
    variants: {
      variant: {
        info: "border-blue-200 bg-blue-50 text-blue-800",
        warning: "border-amber-200 bg-amber-50 text-amber-800",
        error: "border-red-200 bg-red-50 text-red-800",
        success: "border-emerald-200 bg-emerald-50 text-emerald-800"
      }
    },
    defaultVariants: {
      variant: "info"
    }
  }
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, children, ...props }: AlertProps) {
  return (
    <div role="alert" className={cn(alertVariants({ variant, className }))} {...props}>
      {children}
    </div>
  );
}

export function AlertIcon({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mt-0.5 shrink-0", className)}>{children}</div>;
}

export function AlertTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("font-semibold text-sm leading-none", className)}>{children}</p>;
}

export function AlertDescription({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-sm mt-1 leading-relaxed", className)}>{children}</p>;
}
