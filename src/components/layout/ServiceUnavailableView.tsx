import Link from "next/link";
import { AlertTriangle, FileSignature } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export function ServiceUnavailableView() {
  return (
    <main
      role="alert"
      data-testid="service-unavailable"
      className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-4 text-center text-ink"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[8px] border border-amber-200 bg-amber-50 text-amber-800">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-bold text-ink">
        Service temporarily unavailable
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Account and signature-request services are temporarily unavailable.
        Please try again shortly — you can still self-sign PDFs 100% locally in
        your browser.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={`/${SITE_CONFIG.defaultLocale}/sign-pdf`}
          className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-ink px-5 text-sm font-semibold text-envelope hover:bg-avion"
        >
          <FileSignature className="h-4 w-4" />
          <span>Self-sign PDF (Works offline)</span>
        </Link>
        <Link
          href={`/${SITE_CONFIG.defaultLocale}`}
          className="inline-flex h-11 items-center rounded-[6px] border border-ink/25 bg-white px-5 text-sm font-semibold text-ink hover:border-avion hover:text-avion"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
