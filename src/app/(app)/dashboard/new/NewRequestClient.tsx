"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Send,
  Upload,
  Users,
  FileSignature,
  AlertCircle,
  Loader2,
  CheckCircle2,
  UserPlus,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import type { PdfField } from "@/lib/pdf/types";
import { validatePdfBytes } from "@/lib/pdf/validate";
import { PlacementEditor } from "@/components/pdf/PlacementEditor";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Role = "signer" | "approver" | "cc";

interface DraftRecipient {
  id: string;
  name: string;
  email: string;
  role: Role;
  color: string;
}

const RECIPIENT_COLORS = [
  "#1d3f8f",
  "#2563eb",
  "#9333ea",
  "#d97706",
  "#db2777",
  "#059669",
  "#4f46e5",
  "#ea580c",
  "#0284c7",
  "#65a30d",
];

function nextId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function NewRequestClient() {
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [userInfo, setUserInfo] = React.useState<{
    email: string;
    name: string;
    emailVerified: boolean;
  } | null>(null);
  const [quota, setQuota] = React.useState<{
    dailyRemaining: number;
    dailyLimit: number;
    monthlyRemaining: number;
    monthlyLimit: number;
  } | null>(null);
  const [authLoading, setAuthLoading] = React.useState(true);

  // Step 1: PDF & Details
  const [pdfName, setPdfName] = React.useState("");
  const [pdfBytes, setPdfBytes] = React.useState<Uint8Array | null>(null);
  const [uploadedKey, setUploadedKey] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [expiryDays, setExpiryDays] = React.useState<number>(
    SITE_CONFIG.defaultExpiryDays
  );
  const [reminderMode, setReminderMode] = React.useState<"off" | "every_3_days">(
    "off"
  );
  const [requireOtp, setRequireOtp] = React.useState(false);

  // Step 2: Recipients
  const [orderMode, setOrderMode] = React.useState<"parallel" | "sequential">(
    "parallel"
  );
  const [recipients, setRecipients] = React.useState<DraftRecipient[]>([
    {
      id: "rec_1",
      name: "",
      email: "",
      role: "signer",
      color: RECIPIENT_COLORS[0],
    },
  ]);

  // Step 3: Fields & Send
  const [activeRecId, setActiveRecId] = React.useState<string>("rec_1");
  const [fields, setFields] = React.useState<PdfField[]>([]);
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [sentDocId, setSentDocId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/documents")
      .then(async (res) => {
        if (!res.ok) {
          setUserInfo(null);
        } else {
          const data = await res.json();
          setUserInfo(data.user);
          setQuota(data.quota);
        }
      })
      .catch(() => setUserInfo(null))
      .finally(() => setAuthLoading(false));
  }, []);

  const handleFilePick = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const check = await validatePdfBytes(bytes);
      if (!check.ok) {
        setError(`ไม่สามารถใช้ไฟล์นี้ได้ (${check.error})`);
        setUploading(false);
        return;
      }

      const presignRes = await fetch("/api/documents/presign", {
        method: "POST",
      });
      if (!presignRes.ok) {
        const errData = await presignRes.json().catch(() => ({}));
        setError(errData.error || "ไม่สามารถเตรียมพื้นที่อัปโหลดได้");
        setUploading(false);
        return;
      }
      const presigned = (await presignRes.json()) as {
        url: string;
        key: string;
      };

      const putRes = await fetch(presigned.url, {
        method: "PUT",
        headers: { "content-type": "application/pdf" },
        body: bytes,
      });
      if (!putRes.ok) {
        setError("อัปโหลดไฟล์ PDF ไปยังพื้นที่จัดเก็บไม่สำเร็จ");
        setUploading(false);
        return;
      }

      setPdfBytes(bytes);
      setPdfName(file.name);
      setUploadedKey(presigned.key);
      if (!title) {
        setTitle(file.name.replace(/\.pdf$/i, "").slice(0, 120));
      }
    } catch {
      setError("เกิดข้อผิดพลาดระหว่างอัปโหลดไฟล์");
    } finally {
      setUploading(false);
    }
  };

  const addRecipient = (prefill?: { name: string; email: string }) => {
    if (recipients.length >= SITE_CONFIG.maxRecipients) return;
    const id = nextId("rec");
    const color = RECIPIENT_COLORS[recipients.length % RECIPIENT_COLORS.length];
    setRecipients((prev) => [
      ...prev,
      {
        id,
        name: prefill?.name || "",
        email: prefill?.email || "",
        role: "signer",
        color,
      },
    ]);
  };

  const moveRecipient = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= recipients.length) return;
    setRecipients((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeRecipient = (id: string) => {
    if (recipients.length <= 1) return;
    setRecipients((prev) => prev.filter((r) => r.id !== id));
    setFields((prev) => prev.filter((f) => f.recipientId !== id));
  };

  const goToStep3 = () => {
    setError(null);
    for (const r of recipients) {
      if (!r.name.trim() || !r.email.trim().includes("@")) {
        setError("กรุณากรอกชื่อและอีเมลของผู้รับให้ครบทุกคน");
        return;
      }
    }
    const actionable = recipients.filter((r) => r.role !== "cc");
    if (actionable.length === 0) {
      setError("ต้องมีผู้ลงนามหรือผู้อนุมัติอย่างน้อย 1 คน");
      return;
    }
    setActiveRecId(actionable[0].id);
    setStep(3);
  };

  const handleSend = async () => {
    if (!uploadedKey) return;
    setError(null);

    // Ensure every signer has at least one required field
    for (const r of recipients) {
      if (r.role === "signer") {
        const count = fields.filter((f) => f.recipientId === r.id).length;
        if (count === 0) {
          setError(`ผู้ลงนาม "${r.name}" ต้องมีช่องลงนามอย่างน้อย 1 ช่อง`);
          return;
        }
      }
    }

    setSending(true);
    try {
      const recIndexById = new Map(recipients.map((r, i) => [r.id, i]));
      const createRes = await fetch("/api/documents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message,
          originalKey: uploadedKey,
          orderMode,
          expiryDays,
          reminderMode,
          requireOtp,
          recipients: recipients.map((r, idx) => ({
            name: r.name.trim(),
            email: r.email.trim().toLowerCase(),
            role: r.role,
            signingOrder: idx + 1,
          })),
          fields: fields.map((f) => ({
            recipientIndex: recIndexById.get(f.recipientId || "") ?? 0,
            kind: f.kind,
            page: f.page,
            x: f.x,
            y: f.y,
            w: f.w,
            h: f.h,
            required: f.required !== false,
            dateFormat: f.dateFormat,
            numeralSystem: f.numeralSystem,
            label: f.label,
            groupId: f.groupId,
            opacity: f.opacity,
          })),
        }),
      });
      const created = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        setError(created.error || "ไม่สามารถบันทึกเอกสารได้");
        setSending(false);
        return;
      }

      const sendRes = await fetch(`/api/documents/${created.id}/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ turnstileToken }),
      });
      const sent = await sendRes.json().catch(() => ({}));
      if (!sendRes.ok) {
        setError(sent.error || "ไม่สามารถส่งคำขอลงนามได้");
        setSending(false);
        return;
      }

      setSentDocId(created.id);
    } catch {
      setError("เกิดข้อผิดพลาดในการส่งคำขอ กรุณาลองใหม่");
    } finally {
      setSending(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-avion" />
      </div>
    );
  }

  if (!userInfo) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-ink">
          กรุณาเข้าสู่ระบบก่อนส่งขอลายเซ็น
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          ต้องยืนยันอีเมลผู้ส่งเพื่อป้องกันอีเมลหลอกลวง (ผู้รับไม่ต้องสมัครสมาชิก)
        </p>
        <div className="mt-6">
          <Link
            href="/th/login"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-ink px-6 text-sm font-semibold text-white hover:bg-avion"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </main>
    );
  }

  if (sentDocId) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 text-center">
        <div className="rounded-2xl border border-air-deep bg-white p-8 shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-avion" />
          <h1 className="mt-4 text-2xl font-bold text-ink">
            ส่งคำขอลงนามเรียบร้อยแล้ว
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            ระบบได้ส่งลิงก์ลงนามเฉพาะบุคคลไปยังอีเมลของผู้รับเรียบร้อยแล้ว
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              href={`/dashboard/${sentDocId}`}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-ink px-5 text-sm font-semibold text-white hover:bg-avion"
            >
              ติดตามสถานะเอกสาร
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-air-deep bg-white px-5 text-sm font-semibold text-ink hover:bg-envelope"
            >
              กลับหน้าแดชบอร์ด
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const activeRec =
    recipients.find((r) => r.id === activeRecId) || recipients[0];

  return (
    <div className="min-h-screen bg-envelope">
      <header className="border-b border-air-deep bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft hover:text-avion"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>แดชบอร์ด</span>
            </Link>
            <span className="h-4 w-px bg-air" />
            <h1 className="text-base font-bold text-ink">
              ส่งขอลายเซ็น / อนุมัติเอกสาร
            </h1>
          </div>

          {quota && (
            <Badge variant="avion" data-testid="quota-badge">
              สิทธิ์คงเหลือ: {quota.dailyRemaining}/{quota.dailyLimit} วันนี้ •{" "}
              {quota.monthlyRemaining}/{quota.monthlyLimit} เดือนนี้
            </Badge>
          )}
        </div>
      </header>

      {/* Stepper */}
      <div className="border-b border-air-deep bg-white px-4 py-2.5">
        <div className="mx-auto flex max-w-4xl items-center gap-2 text-xs font-semibold">
          {[
            { n: 1 as const, label: "1. อัปโหลด & รายละเอียด" },
            { n: 2 as const, label: "2. ผู้รับเอกสาร" },
            { n: 3 as const, label: "3. วางตำแหน่ง & ส่ง" },
          ].map((s) => (
            <div
              key={s.n}
              className={cn(
                "rounded-full px-3 py-1",
                step === s.n
                  ? "bg-ink text-white"
                  : step > s.n
                    ? "bg-air/40 text-avion-deep"
                    : "bg-air/45 text-ink-soft"
              )}
            >
              {s.label}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="mx-auto mt-4 max-w-4xl px-4">
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {step === 1 && (
        <main className="mx-auto max-w-2xl px-4 py-8">
          <div className="space-y-5 rounded-2xl border border-air-deep bg-white p-6 shadow-xs">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                ไฟล์เอกสาร PDF (สูงสุด 25 MB / 200 หน้า)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-air-deep bg-envelope p-6 text-center hover:border-avion">
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  data-testid="request-pdf-input"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void handleFilePick(f);
                  }}
                />
                {uploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-avion" />
                ) : (
                  <Upload className="h-6 w-6 text-avion" />
                )}
                <span className="mt-2 text-sm font-semibold text-ink">
                  {pdfName || "เลือกไฟล์ PDF เพื่ออัปโหลดไปยังพื้นที่เก็บข้อมูลส่วนตัว"}
                </span>
                <span className="mt-1 text-xs text-ink-soft">
                  อัปโหลดตรงสู่พื้นที่จัดเก็บแบบเข้ารหัส • ลบอัตโนมัติตามกำหนดเวลา
                </span>
              </label>
            </div>

            <div>
              <label
                htmlFor="doc-title"
                className="mb-1 block text-sm font-bold text-ink"
              >
                ชื่อเอกสาร
              </label>
              <Input
                id="doc-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น สัญญาจ้างบริการ ประจำเดือนพฤศจิกายน"
                maxLength={200}
                data-testid="request-title-input"
              />
            </div>

            <div>
              <label
                htmlFor="doc-msg"
                className="mb-1 block text-sm font-bold text-ink"
              >
                ข้อความถึงผู้รับ (ข้อความธรรมดาเท่านั้น สูงสุด 1,000 ตัวอักษร ไม่อนุญาตลิงก์ภายนอก)
              </label>
              <textarea
                id="doc-msg"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                maxLength={1000}
                className="w-full rounded-lg border border-air-deep bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-avion"
                placeholder="กรุณาตรวจสอบรายละเอียดและลงนามภายในกำหนด"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-ink-soft">
                  วันหมดอายุลิงก์ (1–30 วัน)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={expiryDays}
                  onChange={(e) =>
                    setExpiryDays(
                      Math.max(1, Math.min(30, Number(e.target.value) || 14))
                    )
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink-soft">
                  อีเมลแจ้งเตือนอัตโนมัติ
                </label>
                <select
                  value={reminderMode}
                  onChange={(e) =>
                    setReminderMode(e.target.value as "off" | "every_3_days")
                  }
                  className="h-10 w-full rounded-lg border border-air-deep bg-white px-3 text-sm"
                >
                  <option value="off">ปิดการแจ้งเตือน</option>
                  <option value="every_3_days">ส่งเตือนทุก 3 วัน</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={requireOtp}
                onChange={(e) => setRequireOtp(e.target.checked)}
                className="h-4 w-4 accent-avion"
              />
              <span>บังคับยืนยันรหัส OTP ทางอีเมลก่อนเปิดลงนาม</span>
            </label>

            <div className="flex justify-end">
              <Button
                type="button"
                size="lg"
                disabled={!uploadedKey || !title.trim() || uploading}
                onClick={() => {
                  setError(null);
                  setStep(2);
                }}
                data-testid="step1-next-btn"
              >
                ถัดไป: กำหนดผู้รับ
              </Button>
            </div>
          </div>
        </main>
      )}

      {step === 2 && (
        <main className="mx-auto max-w-3xl px-4 py-8">
          <div className="space-y-5 rounded-2xl border border-air-deep bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                <Users className="h-5 w-5 text-avion" />
                <span>รายชื่อผู้รับ (สูงสุด {SITE_CONFIG.maxRecipients} คน)</span>
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    addRecipient({
                      name: userInfo.name,
                      email: userInfo.email,
                    })
                  }
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  เพิ่มตัวเอง
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => addRecipient()}
                  disabled={recipients.length >= SITE_CONFIG.maxRecipients}
                  data-testid="add-recipient-btn"
                >
                  <Plus className="h-3.5 w-3.5" />
                  เพิ่มผู้รับ
                </Button>
              </div>
            </div>

            {/* Parallel vs Sequential */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOrderMode("parallel")}
                className={cn(
                  "rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer",
                  orderMode === "parallel"
                    ? "border-avion bg-air/40 text-ink"
                    : "border-air-deep bg-white text-ink-soft"
                )}
              >
                ส่งพร้อมกันทุกคน (Parallel)
              </button>
              <button
                type="button"
                onClick={() => setOrderMode("sequential")}
                className={cn(
                  "rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer",
                  orderMode === "sequential"
                    ? "border-avion bg-air/40 text-ink"
                    : "border-air-deep bg-white text-ink-soft"
                )}
              >
                ส่งตามลำดับคิว (Sequential)
              </button>
            </div>

            <div className="space-y-3">
              {recipients.map((rec, idx) => (
                <div
                  key={rec.id}
                  className="grid items-center gap-2 rounded-xl border border-air-deep bg-envelope/70 p-3 sm:grid-cols-12"
                >
                  <div className="flex items-center gap-2 sm:col-span-1">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: rec.color }}
                    />
                    {orderMode === "sequential" && (
                      <span className="text-xs font-bold text-ink-soft">
                        #{idx + 1}
                      </span>
                    )}
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      value={rec.name}
                      onChange={(e) =>
                        setRecipients((prev) =>
                          prev.map((r) =>
                            r.id === rec.id ? { ...r, name: e.target.value } : r
                          )
                        )
                      }
                      placeholder="ชื่อ-นามสกุล"
                      data-testid={`recipient-name-${idx}`}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      type="email"
                      value={rec.email}
                      onChange={(e) =>
                        setRecipients((prev) =>
                          prev.map((r) =>
                            r.id === rec.id
                              ? { ...r, email: e.target.value }
                              : r
                          )
                        )
                      }
                      placeholder="email@example.com"
                      data-testid={`recipient-email-${idx}`}
                    />
                  </div>
                  <div className="flex items-center gap-1 sm:col-span-3">
                    <select
                      value={rec.role}
                      onChange={(e) =>
                        setRecipients((prev) =>
                          prev.map((r) =>
                            r.id === rec.id
                              ? { ...r, role: e.target.value as Role }
                              : r
                          )
                        )
                      }
                      className="h-10 flex-1 rounded-lg border border-air-deep bg-white px-2 text-xs font-semibold"
                    >
                      <option value="signer">ผู้ลงนาม (Signer)</option>
                      <option value="approver">ผู้อนุมัติ (Approver)</option>
                      <option value="cc">รับสำเนา (CC)</option>
                    </select>

                    {orderMode === "sequential" && (
                      <div className="flex flex-col">
                        <button
                          type="button"
                          aria-label="Move up"
                          disabled={idx === 0}
                          onClick={() => moveRecipient(idx, -1)}
                          className="p-0.5 text-ink-soft hover:text-ink disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move down"
                          disabled={idx === recipients.length - 1}
                          onClick={() => moveRecipient(idx, 1)}
                          className="p-0.5 text-ink-soft hover:text-ink disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {recipients.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove recipient"
                        onClick={() => removeRecipient(rec.id)}
                        className="rounded p-1.5 text-ink-soft/70 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
              >
                ย้อนกลับ
              </Button>
              <Button
                type="button"
                size="lg"
                onClick={goToStep3}
                data-testid="step2-next-btn"
              >
                ถัดไป: วางตำแหน่งช่องลงนาม
              </Button>
            </div>
          </div>
        </main>
      )}

      {step === 3 && pdfBytes && (
        <div className="flex flex-col">
          {/* Recipient color selector + send controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-air-deep bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-bold text-ink-soft">
                <FileSignature className="h-4 w-4 text-avion" />
                วางช่องสำหรับ:
              </span>
              {recipients
                .filter((r) => r.role !== "cc")
                .map((r) => {
                  const count = fields.filter(
                    (f) => f.recipientId === r.id
                  ).length;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRecId(r.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                        activeRecId === r.id
                          ? "border-ink bg-ink text-envelope"
                          : "border-air-deep bg-white text-ink-soft"
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: r.color }}
                      />
                      <span>{r.name}</span>
                      <span className="opacity-75">({count})</span>
                    </button>
                  );
                })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <TurnstileWidget onToken={setTurnstileToken} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(2)}
              >
                ย้อนกลับ
              </Button>
              <Button
                type="button"
                disabled={sending}
                onClick={() => void handleSend()}
                data-testid="send-request-btn"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>ส่งคำขอลงนาม</span>
              </Button>
            </div>
          </div>

          <PlacementEditor
            locale="th"
            pdfName={pdfName}
            pdfBytes={pdfBytes}
            externalFields={fields}
            onFieldsChange={setFields}
            activeRecipient={
              activeRec
                ? {
                    id: activeRec.id,
                    label: activeRec.name,
                    color: activeRec.color,
                  }
                : undefined
            }
            allRecipients={recipients
              .filter((r) => r.role !== "cc")
              .map((r) => ({
                id: r.id,
                label: r.name || r.email,
                color: r.color,
              }))}
            hideDownload
          />
        </div>
      )}
    </div>
  );
}
