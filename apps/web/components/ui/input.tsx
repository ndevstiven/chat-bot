import * as React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Show error state */
  hasError?: boolean;
}

export function Input({ className, hasError, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-md border bg-[var(--color-surface)] px-3 text-sm text-[var(--color-foreground)]",
        "placeholder:text-[var(--color-muted-foreground)]",
        "outline-none transition-colors duration-150",
        "focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-0 focus-visible:border-[var(--color-ring)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "read-only:bg-[var(--color-muted)]",
        hasError
          ? "border-[var(--color-destructive)] focus-visible:ring-red-300"
          : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]",
        className
      )}
      aria-invalid={hasError ? "true" : undefined}
      {...props}
    />
  );
}
