import * as React from "react";
import { cn } from "@/lib/utils";
import {
  MARK_HOLES,
  MARK_P_PATH,
  WORDMARK_PATHS,
  WORDMARK_VIEWBOX,
} from "./brand-paths";

/**
 * The playdf postage stamp: a perforated red stamp carrying a lowercase "p",
 * cancelled by three postmark waves. The waves drop out at small sizes
 * (`cancelled={false}`) because below ~28px they read as noise.
 */
export function BrandMark({
  className,
  cancelled = true,
  title,
}: {
  className?: string;
  cancelled?: boolean;
  title?: string;
}) {
  const maskId = React.useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <mask id={`perf-${maskId}`}>
          <rect width="100" height="100" fill="#fff" />
          <g fill="#000">
            {MARK_HOLES.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={3.1} />
            ))}
          </g>
        </mask>
      </defs>
      <rect
        x="8"
        y="8"
        width="80"
        height="80"
        fill="var(--stamp-red)"
        mask={`url(#perf-${maskId})`}
      />
      <rect
        x="15.5"
        y="15.5"
        width="65"
        height="65"
        fill="none"
        stroke="var(--envelope)"
        strokeWidth="1.6"
      />
      <path d={MARK_P_PATH} fill="var(--envelope)" />
      {cancelled && (
        <g
          fill="none"
          stroke="var(--ink)"
          strokeWidth="3.2"
          strokeLinecap="round"
        >
          <path d="M60 19 q4.5 -4.5 9 0 t9 0 t9 0 t9 0" />
          <path d="M60 27 q4.5 -4.5 9 0 t9 0 t9 0 t9 0" />
          <path d="M60 35 q4.5 -4.5 9 0 t9 0 t9 0 t9 0" />
        </g>
      )}
    </svg>
  );
}

/**
 * Wordmark: "playdf". The p and the df are set in stamp red so the word
 * quietly spells PDF; "lay" stays in postmark ink.
 */
export function BrandWordmark({
  className,
  title = "playdf",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      className={cn("shrink-0", className)}
      role="img"
      aria-label={title}
    >
      {WORDMARK_PATHS.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill={p.accent ? "var(--stamp-red)" : "var(--ink)"}
        />
      ))}
    </svg>
  );
}

export function BrandLockup({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark className="h-9 w-9" />
      <BrandWordmark className="h-6 w-auto translate-y-[3px]" />
    </span>
  );
}
