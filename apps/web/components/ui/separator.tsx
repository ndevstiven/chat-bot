import { cn } from "@/lib/utils";

interface SeparatorProps {
  className?: string;
  orientation?: "horizontal" | "vertical";
}

export function Separator({ className, orientation = "horizontal" }: SeparatorProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("w-px self-stretch bg-slate-200", className)}
      />
    );
  }

  return (
    <hr
      role="separator"
      className={cn("border-0 border-t border-slate-200", className)}
    />
  );
}
