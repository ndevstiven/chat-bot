import type { ComponentChildren, JSX } from "preact";
import { cn } from "@/lib/utils";

type CardProps = JSX.HTMLAttributes<HTMLDivElement> & {
  className?: string;
  children?: ComponentChildren;
};

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div
      className={cn("rounded-lg border bg-card text-card-foreground shadow-sm", className)}
      {...props}
    >
      {children}
    </div>
  );
}
