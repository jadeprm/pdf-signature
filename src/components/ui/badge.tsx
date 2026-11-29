import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "avion" | "ink" | "amber" | "red";
}) {
  const styles = {
    default: "bg-air/50 text-ink border-air-deep",
    avion: "bg-air/70 text-avion-deep border-air-deep",
    ink: "bg-envelope text-ink-soft border-air-deep",
    amber: "bg-amber-50 text-amber-900 border-amber-200",
    red: "bg-stamp/10 text-stamp-deep border-stamp/30",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-0.5 text-xs font-semibold",
        styles,
        className
      )}
      {...props}
    />
  );
}
