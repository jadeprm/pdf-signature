"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

export function TurnstileWidget({
  onToken,
}: {
  onToken: (token: string) => void;
}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
  const isProd = process.env.NODE_ENV === "production";
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!siteKey) {
      // Dev bypass ONLY in non-production environments; fail closed in production
      onToken(isProd ? "" : "dev-turnstile-ok");
      return;
    }
    let widgetId: string | null = null;
    const mount = () => {
      if (!containerRef.current || !window.turnstile) return;
      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => onToken(token),
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    };

    if (window.turnstile) {
      mount();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]'
      );
      if (existing) {
        existing.addEventListener("load", mount);
      } else {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.addEventListener("load", mount);
        document.head.appendChild(script);
      }
    }

    return () => {
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // ignore
        }
      }
    };
  }, [siteKey, isProd, onToken]);

  // Never show a dev/debug badge in UI. In production without keys, fail closed visibly.
  if (!siteKey) {
    if (isProd) {
      return (
        <div
          role="alert"
          data-testid="turnstile-unavailable"
          className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Bot protection is temporarily unavailable. Protected submissions are
            paused until verification keys are configured.
          </span>
        </div>
      );
    }
    return null;
  }

  return <div ref={containerRef} className="min-h-[65px]" />;
}
