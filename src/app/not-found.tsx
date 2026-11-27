import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  robots: { index: false, follow: false },
};

/** Zero ads on error/404 pages per AdSense policy. */
export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-5xl font-bold text-teal-700">404</p>
      <h1 className="mt-3 text-xl font-bold text-slate-900">
        ไม่พบหน้าที่คุณต้องการ / Page Not Found
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        ลิงก์อาจไม่ถูกต้องหรือเอกสารหมดอายุแล้ว
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/th"
          className="inline-flex h-10 items-center rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          กลับหน้าแรก
        </Link>
        <Link
          href="/th/sign-pdf"
          className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
        >
          เซ็น PDF
        </Link>
      </div>
    </main>
  );
}
