import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Rubber-ink wear, defined once per page: a slight edge displacement plus a
 * low-frequency fade, so postmarks and date stamps read as inked impressions
 * rather than clean vector. Logos never take this filter.
 */
export function InkWearDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id="ink-wear" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="grain" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="rough" />
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="blotch" />
        <feColorMatrix
          in="blotch"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.45"
          result="fade"
        />
        <feComposite in="rough" in2="fade" operator="in" />
      </filter>
    </svg>
  );
}

/**
 * A circular postmark: double ring, text set on the upper and lower arcs,
 * two short lines in the middle, optional wavy cancellation to its right.
 * Postmarks are this brand's unit of record: every one maps to an event
 * on the audit page.
 */
export function Postmark({
  top,
  bottom,
  center,
  centerSub,
  tone = "ink",
  waves = false,
  worn = false,
  className,
}: {
  top: string;
  bottom: string;
  center: string;
  centerSub?: string;
  tone?: "ink" | "red" | "blue";
  waves?: boolean;
  /** Rubber-ink wear; needs <InkWearDefs /> on the page. */
  worn?: boolean;
  className?: string;
}) {
  const id = React.useId().replace(/:/g, "");
  const color =
    tone === "red"
      ? "var(--stamp-red)"
      : tone === "blue"
        ? "var(--avion-blue)"
        : "var(--ink)";
  const vbWidth = waves ? 200 : 120;
  return (
    <svg
      viewBox={`0 0 ${vbWidth} 120`}
      className={cn("shrink-0", className)}
      aria-hidden="true"
      fill="none"
      stroke={color}
      style={{ color, filter: worn ? "url(#ink-wear)" : undefined }}
    >
      <defs>
        <path id={`arc-top-${id}`} d="M 17 60 A 43 43 0 0 1 103 60" />
        <path id={`arc-bot-${id}`} d="M 14 60 A 46 46 0 0 0 106 60" />
      </defs>
      <circle cx="60" cy="60" r="55" strokeWidth="3" />
      <line x1="12" y1="45" x2="108" y2="45" strokeWidth="1.6" />
      <line x1="12" y1="77" x2="108" y2="77" strokeWidth="1.6" />
      <g
        fill="currentColor"
        stroke="none"
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          letterSpacing: "0.06em",
        }}
      >
        <text fontSize="8.6" textAnchor="middle">
          <textPath href={`#arc-top-${id}`} startOffset="50%">
            {top}
          </textPath>
        </text>
        <text fontSize="8.6" textAnchor="middle" dominantBaseline="hanging">
          <textPath href={`#arc-bot-${id}`} startOffset="50%">
            {bottom}
          </textPath>
        </text>
        <text
          x="60"
          y={centerSub ? 62 : 66}
          fontSize={center.length > 5 ? 15 : 19}
          textAnchor="middle"
          style={{ fontWeight: 800 }}
        >
          {center}
        </text>
        {centerSub && (
          <text x="60" y="73" fontSize="8.5" textAnchor="middle" style={{ letterSpacing: "0.04em" }}>
            {centerSub}
          </text>
        )}
      </g>
      {waves && (
        <g strokeWidth="3" strokeLinecap="round">
          <path d="M 120 44 q 9 -8 18 0 t 18 0 t 18 0 t 18 0" />
          <path d="M 120 60 q 9 -8 18 0 t 18 0 t 18 0 t 18 0" />
          <path d="M 120 76 q 9 -8 18 0 t 18 0 t 18 0 t 18 0" />
        </g>
      )}
    </svg>
  );
}

/** The blue PAR AVION etiquette stuck on every airmail envelope. */
export function ParAvionLabel({
  sub,
  className,
}: {
  sub: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex flex-col items-start rounded-[3px] bg-avion px-3 py-1.5 text-envelope ring-1 ring-avion ring-offset-2 ring-offset-envelope",
        className
      )}
    >
      <span
        lang="fr"
        className="font-display text-[15px] font-extrabold leading-none tracking-[0.14em]"
      >
        PAR AVION
      </span>
      <span className="mt-1 text-[10px] font-semibold uppercase leading-none tracking-[0.18em] text-air">
        {sub}
      </span>
    </div>
  );
}

/** A rubber date stamp, inked in red, set slightly off-square. */
export function DateStamp({
  date,
  caption,
  rotate = 0,
  className,
}: {
  date: string;
  caption: string;
  rotate?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center rounded-[6px] border-[2.5px] border-stamp px-4 py-2 text-stamp mix-blend-multiply",
        className
      )}
      style={{ transform: `rotate(${rotate}deg)`, filter: "url(#ink-wear)" }}
    >
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] opacity-90">
        {caption}
      </span>
      <span className="font-display text-lg font-extrabold leading-tight sm:text-xl">
        {date}
      </span>
    </div>
  );
}
