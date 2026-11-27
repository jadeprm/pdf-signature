"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  FileSignature,
  Settings,
  Loader2,
  AlertCircle,
  FileText,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatThaiDate } from "@/lib/pdf/dates";
import { cn } from "@/lib/utils";

interface DocListItem {
  id: string;
  title: string;
  status: string;
  orderMode: string;
  pageCount: number;
  expiresAt: string;
  createdAt: string;
  signedCount: number;
  totalSigners: number;
}

const STATUS_OPTIONS = [
  { key: "", label: "ทั้งหมด" },
  { key: "draft", label: "ฉบับร่าง" },
  { key: "sent", label: "ส่งแล้ว" },
  { key: "in_progress", label: "รอเซ็น" },
  { key: "completed", label: "เสร็จสมบูรณ์" },
  { key: "declined", label: "ถูกปฏิเสธ" },
  { key: "expired", label: "หมดอายุ" },
  { key: "voided", label: "ยกเลิก" },
] as const;

function statusChip(doc: DocListItem): {
  label: string;
  variant: "default" | "teal" | "slate" | "amber" | "red";
} {
  switch (doc.status) {
    case "draft":
      return { label: "ฉบับร่าง", variant: "slate" };
    case "sent":
      return {
        label:
          doc.totalSigners > 0
            ? `รอเซ็น ${doc.signedCount}/${doc.totalSigners}`
            : "ส่งแล้ว",
        variant: "amber",
      };
    case "in_progress":
      return {
        label: `รอเซ็น ${doc.signedCount}/${doc.totalSigners}`,
        variant: "amber",
      };
    case "completed":
      return { label: "เสร็จสมบูรณ์", variant: "teal" };
    case "declined":
      return { label: "ถูกปฏิเสธ", variant: "red" };
    case "expired":
      return { label: "หมดอายุ", variant: "slate" };
    case "voided":
      return { label: "ยกเลิก", variant: "slate" };
    default:
      return { label: doc.status, variant: "default" };
  }
}

export function DashboardClient() {
  const [loading, setLoading] = React.useState(true);
  const [unauth, setUnauth] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [docs, setDocs] = React.useState<DocListItem[]>([]);
  const [quota, setQuota] = React.useState<{
    dailyRemaining: number;
    dailyLimit: number;
    monthlyRemaining: number;
    monthlyLimit: number;
  } | null>(null);
  const [userEmail, setUserEmail] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [query, setQuery] = React.useState("");

  const [reloadTick, setReloadTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (statusFilter) qs.set("status", statusFilter);
    if (query.trim()) qs.set("q", query.trim());

    fetch(`/api/documents?${qs.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        if (!res.ok) {
          setError("ไม่สามารถโหลดรายการเอกสารได้ กรุณาลองใหม่");
          return;
        }
        const data = await res.json();
        if (!active) return;
        setError(null);
        setDocs(data.documents || []);
        setQuota(data.quota || null);
        setUserEmail(data.user?.email || "");
      })
      .catch(() => {
        if (active) setError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, query, reloadTick]);

  if (unauth) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          เข้าสู่ระบบเพื่อดูเอกสารของคุณ
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          ติดตามสถานะคำขอลายเซ็นและดาวน์โหลดเอกสารฉบับสมบูรณ์
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/th/login"
            className="inline-flex h-11 items-center rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white hover:bg-teal-800"
          >
            เข้าสู่ระบบ
          </Link>
          <Link
            href="/th/sign-pdf"
            className="inline-flex h-11 items-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
          >
            เซ็น PDF เอง (ไม่ต้องสมัคร)
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link
            href="/th"
            className="flex items-center gap-2 font-bold text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <FileSignature className="h-4 w-4" />
            </span>
            <span>{SITE_CONFIG.brandName}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {quota && (
              <Badge variant="teal">
                สิทธิ์ส่งคงเหลือ: {quota.dailyRemaining}/{quota.dailyLimit} วันนี้ •{" "}
                {quota.monthlyRemaining}/{quota.monthlyLimit} เดือนนี้
              </Badge>
            )}
            <Link
              href="/dashboard/settings"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>ตั้งค่า</span>
            </Link>
            <Link
              href="/dashboard/new"
              data-testid="new-request-link"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>ส่งขอลายเซ็นใหม่</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">เอกสารของฉัน</h1>
            {userEmail && (
              <p className="mt-0.5 text-xs text-slate-500">
                บัญชีผู้ส่ง: {userEmail}
              </p>
            )}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อเอกสาร..."
              className="pl-9"
            />
          </div>
        </div>

        {/* Status chips */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                statusFilter === opt.key
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="ml-auto"
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
            >
              ลองใหม่
            </Button>
          </div>
        )}

        {loading ? (
          <div className="mt-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
          </div>
        ) : docs.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileText className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-base font-bold text-slate-900">
              ยังไม่มีคำขอลายเซ็นในหมวดนี้
            </p>
            <p className="mt-1 text-sm text-slate-600">
              เริ่มอัปโหลดไฟล์ PDF เพื่อส่งให้ผู้อื่นลงนามหรืออนุมัติได้ฟรี
            </p>
            <div className="mt-5">
              <Link
                href="/dashboard/new"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" />
                <span>สร้างคำขอแรก</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid gap-3">
            {docs.map((doc) => {
              const chip = statusChip(doc);
              return (
                <Link
                  key={doc.id}
                  href={`/dashboard/${doc.id}`}
                  data-testid="dashboard-doc-card"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-colors hover:border-teal-500"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {doc.pageCount} หน้า • สร้างเมื่อ{" "}
                      {formatThaiDate(doc.createdAt)} • หมดอายุ{" "}
                      {formatThaiDate(doc.expiresAt)}
                    </p>
                  </div>
                  <Badge variant={chip.variant}>{chip.label}</Badge>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
