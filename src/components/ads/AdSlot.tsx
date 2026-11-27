"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>> & {
      requestNonPersonalizedAds?: number;
    };
  }
}

interface AdSlotProps {
  slotEnvKey: "home" | "tool" | "guide";
  format?: "horizontal" | "rectangle";
  /** Hard policy guard: draft pages MUST NEVER show ads */
  isDraft?: boolean;
  className?: string;
}

function resolveSlotId(key: AdSlotProps["slotEnvKey"]): string {
  if (key === "home") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME || "";
  if (key === "tool") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL || "";
  return process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE || "";
}

/**
 * AdSense-policy-safe ad container:
 * - Never renders on draft pages (`isDraft === true`).
 * - Fixed min-height to keep CLS < 0.1.
 * - Minimum 150px vertical separation (`my-[150px]`) from interactive controls.
 * - Distinct muted chrome + explicit "โฆษณา / Advertisement" label.
 * - Lazy-loaded below the fold via IntersectionObserver.
 * - Grey placeholder box in dev when publisher/slot env vars are unset.
 */
export function AdSlot({
  slotEnvKey,
  format = "horizontal",
  isDraft = false,
  className,
}: AdSlotProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);
  const pushedRef = React.useRef(false);

  const pubId = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || "";
  const slotId = resolveSlotId(slotEnvKey);

  React.useEffect(() => {
    if (isDraft) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isDraft]);

  React.useEffect(() => {
    if (isDraft || !visible || !pubId || !slotId || pushedRef.current) return;
    pushedRef.current = true;
    try {
      const ads = (window.adsbygoogle = window.adsbygoogle || []);
      ads.push({});
    } catch {
      // ignore adblocker errors
    }
  }, [isDraft, visible, pubId, slotId]);

  if (isDraft) return null;

  const minHeightClass =
    format === "rectangle" ? "min-h-[250px]" : "min-h-[100px]";

  return (
    <aside
      ref={containerRef}
      aria-label="Advertisement"
      data-testid="ad-slot"
      className={cn(
        "my-[150px] mx-auto w-full max-w-4xl rounded-xl border border-slate-200 bg-slate-100/90 p-3 text-center",
        className
      )}
    >
      <p className="mb-2 text-[11px] font-semibold tracking-wide text-slate-500">
        โฆษณา / Advertisement
      </p>

      <div
        className={cn(
          "flex w-full items-center justify-center overflow-hidden rounded-lg bg-slate-200/70",
          minHeightClass
        )}
      >
        {pubId && slotId && visible ? (
          <ins
            className="adsbygoogle block w-full"
            style={{
              display: "block",
              minHeight: format === "rectangle" ? "250px" : "100px",
            }}
            data-ad-client={pubId}
            data-ad-slot={slotId}
            data-ad-format={format === "rectangle" ? "rectangle" : "horizontal"}
            data-full-width-responsive="true"
          />
        ) : (
          <span className="text-xs font-medium text-slate-500">
            Ad placeholder ({format})
          </span>
        )}
      </div>
    </aside>
  );
}
