"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Never leaks stack traces and never loads ads. */
export default function GlobalRouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-bold text-slate-900">
        เกิดข้อผิดพลาดชั่วคราว / Something went wrong
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        กรุณาลองโหลดหน้านี้อีกครั้ง หรือกลับไปหน้าแรก
      </p>
      <div className="mt-6 flex gap-3">
        <Button type="button" onClick={reset}>
          ลองใหม่ / Try again
        </Button>
        <Link
          href="/th"
          className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
        >
          หน้าแรก
        </Link>
      </div>
    </main>
  );
}
