"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SettingsClient() {
  const [busy, setBusy] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleDeleteAll = async () => {
    if (
      !confirm(
        "ยืนยันการลบบัญชี ไฟล์เอกสารทั้งหมดในระบบจัดเก็บ และข้อมูลส่วนบุคคลทั้งหมดถาวร? การดำเนินการนี้ไม่สามารถย้อนกลับได้"
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetch("/api/account/delete", { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      setError("ไม่สามารถลบบัญชีได้ กรุณาเข้าสู่ระบบใหม่แล้วลองอีกครั้ง");
      return;
    }
    setDeleted(true);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>กลับแดชบอร์ด</span>
      </Link>

      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        ตั้งค่าบัญชีและความเป็นส่วนตัว (PDPA)
      </h1>

      {deleted ? (
        <div className="mt-6 rounded-2xl border border-teal-200 bg-teal-50 p-6 text-teal-900">
          <CheckCircle2 className="h-8 w-8 text-teal-700" />
          <p className="mt-2 font-bold">
            ลบบัญชีและข้อมูลทั้งหมดออกจากระบบเรียบร้อยแล้ว
          </p>
          <Link
            href="/th"
            className="mt-4 inline-block text-sm font-semibold underline"
          >
            กลับหน้าแรก
          </Link>
        </div>
      ) : (
        <section className="mt-6 rounded-2xl border border-red-200 bg-white p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <h2 className="text-base font-bold text-red-800">
                ลบบัญชีและข้อมูลทั้งหมด
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                ใช้สิทธิของเจ้าของข้อมูลส่วนบุคคล (PDPA) เพื่อลบไฟล์ PDF ต้นฉบับ
                ไฟล์ที่ลงนามแล้ว ลายเซ็น เอกสาร และบัญชีผู้ใช้ทั้งหมดอย่างถาวร
              </p>
            </div>
          </div>

          {error && <p className="mt-3 text-xs font-semibold text-red-600">{error}</p>}

          <div className="mt-5">
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void handleDeleteAll()}
              data-testid="pdpa-delete-account-btn"
            >
              <Trash2 className="h-4 w-4" />
              <span>ลบบัญชีและข้อมูลทั้งหมด</span>
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}
