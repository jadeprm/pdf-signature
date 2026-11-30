"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand/BrandLogo";

/** Never leaks stack traces and never loads ads. */
export default function GlobalRouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-4 text-center text-ink">
      <BrandMark className="mb-4 h-12 w-12" />
      <h1 className="text-2xl font-bold text-ink">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        Please try reloading this page or return to the home page.
      </p>
      <div className="mt-6 flex gap-3">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Link
          href="/en"
          className="inline-flex h-10 items-center rounded-[6px] border border-ink/25 bg-white px-5 text-sm font-semibold text-ink hover:border-avion hover:text-avion"
        >
          Home
        </Link>
      </div>
    </main>
  );
}
