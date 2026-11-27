import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "teal" | "slate" | "amber" | "red";
}) {
  const styles = {
    default: "bg-slate-100 text-slate-800 border-slate-200",
    teal: "bg-teal-50 text-teal-800 border-teal-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles,
        className
      )}
      {...props}
    />
  );
}
