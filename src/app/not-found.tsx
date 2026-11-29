import Link from "next/link";
import type { Metadata } from "next";
import { BrandMark } from "@/components/brand/BrandLogo";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  robots: { index: false, follow: false },
};

/** Zero ads on error/404 pages per AdSense policy. */
export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-4 text-center text-ink">
      <BrandMark className="mb-4 h-12 w-12" />
      <p className="text-5xl font-bold text-avion">404</p>
      <h1 className="mt-3 text-xl font-bold text-ink">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        The link may be invalid or the document has expired.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/en"
          className="inline-flex h-10 items-center rounded-[6px] bg-ink px-5 text-sm font-semibold text-envelope hover:bg-avion"
        >
          Back to home
        </Link>
        <Link
          href="/en/sign-pdf"
          className="inline-flex h-10 items-center rounded-[6px] border border-ink/25 bg-white px-5 text-sm font-semibold text-ink hover:border-avion hover:text-avion"
        >
          Sign PDF
        </Link>
      </div>
    </main>
  );
}
