"use client";

import * as React from "react";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  MailCheck,
  Flag,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { BrandMark } from "@/components/brand/BrandLogo";
import {
  destroyPdfDocument,
  renderPdfPageToCanvas,
} from "@/lib/pdf/pdfjs";
import { formatFieldDate } from "@/lib/pdf/dates";
import type { DateFormat, FieldKind, NumeralSystem } from "@/lib/pdf/types";
import { SignatureModal } from "@/components/pdf/SignatureModal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AssignedField {
  id: string;
  kind: FieldKind;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  required: boolean;
  dateFormat: DateFormat | null;
  numeralSystem?: NumeralSystem | null;
  label?: string | null;
  groupId?: string | null;
  opacity?: number | null;
}

interface SigningViewData {
  documentId: string;
  title: string;
  message: string;
  pageCount: number;
  expiresAt: string;
  senderEmail: string;
  senderName: string;
  recipient: {
    id: string;
    name: string;
    email: string;
    role: "signer" | "approver" | "cc";
  };
  otpRequired: boolean;
  pdfUrl: string | null;
  fields: AssignedField[];
}

export function SignTokenClient({ token }: { token: string }) {
  const [loading, setLoading] = React.useState(true);
  const [fatalError, setFatalError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<SigningViewData | null>(null);
  const [pdfBytes, setPdfBytes] = React.useState<Uint8Array | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);

  // OTP state
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [otpBusy, setOtpBusy] = React.useState(false);
  const [otpErr, setOtpErr] = React.useState<string | null>(null);

  // Field values
  const [textValues, setTextValues] = React.useState<Record<string, string>>(
    {}
  );
  const [sigValues, setSigValues] = React.useState<
    Record<string, { dataUrl: string; width: number; height: number }>
  >({});
  const [activeFieldId, setActiveFieldId] = React.useState<string | null>(null);
  const [sigModalOpen, setSigModalOpen] = React.useState(false);
  const [sigModalKind, setSigModalKind] = React.useState<
    "signature" | "initials" | "seal"
  >("signature");

  // Consent, submit, decline, abuse report
  const [consent, setConsent] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitErr, setSubmitErr] = React.useState<string | null>(null);
  const [doneState, setDoneState] = React.useState<
    "signed" | "approved" | "declined" | null
  >(null);

  const [declineOpen, setDeclineOpen] = React.useState(false);
  const [declineReason, setDeclineReason] = React.useState("");

  const [abuseOpen, setAbuseOpen] = React.useState(false);
  const [abuseReason, setAbuseReason] = React.useState("");
  const [abuseDone, setAbuseDone] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [reloadTick, setReloadTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/sign/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msgMap: Record<string, string> = {
            TOKEN_INVALID_OR_USED: "ลิงก์นี้ไม่ถูกต้องหรือถูกใช้งานไปแล้ว",
            TOKEN_EXPIRED: "ลิงก์ลงนามนี้หมดอายุแล้ว กรุณาติดต่อผู้ส่ง",
            DOCUMENT_VOIDED: "ผู้ส่งได้ยกเลิกเอกสารนี้แล้ว",
            DOCUMENT_DECLINED: "เอกสารนี้ถูกปฏิเสธแล้ว",
            DOCUMENT_COMPLETED: "เอกสารนี้ลงนามเสร็จสมบูรณ์แล้ว",
            ALREADY_ACTED: "คุณได้ดำเนินการเอกสารนี้ไปแล้ว",
          };
          setFatalError(msgMap[json.error] || "ไม่สามารถเปิดเอกสารนี้ได้");
          return;
        }

        const view = json as SigningViewData;
        setFatalError(null);
        setData(view);

        const initText: Record<string, string> = {};
        for (const f of view.fields) {
          if (f.kind === "date") {
            initText[f.id] = formatFieldDate(
              f.dateFormat ?? "th",
              new Date(),
              { numerals: f.numeralSystem ?? "latin" }
            );
          } else if (f.kind === "name") {
            initText[f.id] = view.recipient.name;
          } else if (f.kind === "checkbox") {
            initText[f.id] = "true";
          } else if (f.kind === "thumb") {
            initText[f.id] = f.label || "Thumb Impression";
          }
        }
        setTextValues((prev) => ({ ...initText, ...prev }));
        if (view.fields[0]) {
          setCurrentPage(view.fields[0].page);
          setActiveFieldId(view.fields[0].id);
        }

        if (view.pdfUrl && !view.otpRequired) {
          const pdfRes = await fetch(view.pdfUrl);
          if (pdfRes.ok && active) {
            const buf = new Uint8Array(await pdfRes.arrayBuffer());
            setPdfBytes(buf);
          }
        }
      })
      .catch(() => {
        if (active) setFatalError("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, reloadTick]);

  React.useEffect(() => {
    return () => {
      destroyPdfDocument(pdfBytes);
    };
  }, [pdfBytes]);

  React.useEffect(() => {
    if (!pdfBytes || !canvasRef.current) return;
    void renderPdfPageToCanvas(pdfBytes, currentPage, canvasRef.current, 720);
  }, [pdfBytes, currentPage]);

  const isFieldFilled = (f: AssignedField): boolean => {
    if (f.kind === "signature" || f.kind === "initials" || f.kind === "seal") {
      return Boolean(sigValues[f.id]?.dataUrl);
    }
    if (f.kind === "checkbox" || f.kind === "thumb") return true;
    return Boolean((textValues[f.id] || "").trim());
  };

  const nextUnfilledField = React.useMemo(() => {
    if (!data) return null;
    return data.fields.find((f) => !isFieldFilled(f)) || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, textValues, sigValues]);

  const jumpToNextField = () => {
    const target = nextUnfilledField || data?.fields[0];
    if (!target) return;
    setCurrentPage(target.page);
    setActiveFieldId(target.id);
    if (
      target.kind === "signature" ||
      target.kind === "initials" ||
      target.kind === "seal"
    ) {
      setSigModalKind(target.kind);
      setSigModalOpen(true);
    }
  };

  const handleSendOtp = async () => {
    setOtpBusy(true);
    setOtpErr(null);
    const res = await fetch(`/api/sign/${encodeURIComponent(token)}/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "send" }),
    });
    setOtpBusy(false);
    if (!res.ok) {
      setOtpErr("ไม่สามารถส่งรหัส OTP ได้ กรุณาลองใหม่");
      return;
    }
    setOtpSent(true);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpBusy(true);
    setOtpErr(null);
    const res = await fetch(`/api/sign/${encodeURIComponent(token)}/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "verify", code: otpCode }),
    });
    setOtpBusy(false);
    if (!res.ok) {
      setOtpErr("รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว");
      return;
    }
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const handleSubmit = async (action: "sign" | "approve" | "decline") => {
    if (!data) return;
    setSubmitErr(null);

    if (action !== "decline") {
      if (!consent) {
        setSubmitErr("กรุณาติ๊กยินยอมใช้ลายมือชื่ออิเล็กทรอนิกส์ก่อนยืนยัน");
        return;
      }
      if (data.recipient.role === "signer") {
        const missing = data.fields.find(
          (f) => f.required && !isFieldFilled(f)
        );
        if (missing) {
          setCurrentPage(missing.page);
          setActiveFieldId(missing.id);
          setSubmitErr("กรุณากรอกหรือลงลายเซ็นในช่องที่จำเป็นให้ครบทุกช่อง");
          return;
        }
      }
    } else if (!declineReason.trim()) {
      setSubmitErr("กรุณาระบุเหตุผลการปฏิเสธ");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        action,
        consent,
        expectedDocumentId: data.documentId,
        declineReason: action === "decline" ? declineReason.trim() : undefined,
        fields:
          action === "decline"
            ? undefined
            : data.fields.map((f) => ({
                fieldId: f.id,
                text: textValues[f.id],
                pngDataUrl: sigValues[f.id]?.dataUrl,
              })),
      };

      const res = await fetch(`/api/sign/${encodeURIComponent(token)}/submit`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitErr(json.error || "ไม่สามารถบันทึกการลงนามได้ กรุณาลองใหม่");
        setSubmitting(false);
        return;
      }

      setDeclineOpen(false);
      setDoneState(
        action === "decline"
          ? "declined"
          : action === "approve"
            ? "approved"
            : "signed"
      );
    } catch {
      setSubmitErr("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAbuseSubmit = async () => {
    if (!data || !abuseReason.trim()) return;
    await fetch("/api/abuse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        documentId: data.documentId,
        reporterEmail: data.recipient.email,
        reason: abuseReason.trim(),
        turnstileToken: "dev-turnstile-ok",
      }),
    }).catch(() => {});
    setAbuseDone(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-envelope">
        <Loader2 className="h-6 w-6 animate-spin text-avion" />
      </div>
    );
  }

  if (fatalError || !data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 text-center">
        <div className="rounded-2xl border border-air-deep bg-white p-8 shadow-xs">
          <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-3 text-xl font-bold text-ink">
            ไม่สามารถเปิดลิงก์ลงนามได้
          </h1>
          <p className="mt-2 text-sm text-ink-soft">{fatalError}</p>
        </div>
      </main>
    );
  }

  if (doneState) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 text-center">
        <div
          className="rounded-2xl border border-air-deep bg-white p-8 shadow-sm"
          data-testid="sign-done-card"
        >
          {doneState === "declined" ? (
            <XCircle className="mx-auto h-12 w-12 text-red-600" />
          ) : (
            <CheckCircle2 className="mx-auto h-12 w-12 text-avion" />
          )}
          <h1 className="mt-4 text-2xl font-bold text-ink">
            {doneState === "declined"
              ? "บันทึกการปฏิเสธเอกสารเรียบร้อยแล้ว"
              : doneState === "approved"
                ? "อนุมัติเอกสารเรียบร้อยแล้ว"
                : "ลงนามเอกสารเรียบร้อยแล้ว"}
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            {doneState === "declined"
              ? "ระบบได้แจ้งผู้ส่งพร้อมเหตุผลแล้ว และหยุดขั้นตอนเอกสารนี้ทันที"
              : "เมื่อผู้เกี่ยวข้องทุกคนดำเนินการครบ ระบบจะส่งไฟล์ PDF ฉบับสมบูรณ์พร้อมประวัติการลงนามให้ทางอีเมล"}
          </p>
        </div>
      </main>
    );
  }

  if (data.otpRequired) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <div className="rounded-2xl border border-air-deep bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-ink">
            ยืนยันตัวตนด้วย OTP ทางอีเมล
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            ผู้ส่ง ({data.senderEmail}) กำหนดให้ยืนยันรหัส OTP ก่อนเปิดดูเอกสาร &ldquo;{data.title}&rdquo;
          </p>
          {!otpSent ? (
            <Button
              type="button"
              size="lg"
              className="mt-5 w-full"
              disabled={otpBusy}
              onClick={() => void handleSendOtp()}
            >
              ส่งรหัส OTP ไปที่ {data.recipient.email}
            </Button>
          ) : (
            <form
              onSubmit={(e) => void handleVerifyOtp(e)}
              className="mt-5 space-y-3"
            >
              <Input
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="กรอกรหัส 6 หลัก"
                maxLength={6}
              />
              {otpErr && <p className="text-xs text-red-600">{otpErr}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={otpBusy}>
                ยืนยันรหัส OTP
              </Button>
            </form>
          )}
        </div>
      </main>
    );
  }

  const pageFields = data.fields.filter((f) => f.page === currentPage);

  return (
    <div className="min-h-screen bg-envelope pb-28">
      {/* 6px Par Avion top edge: registered-mail trust cue on signing page only */}
      <div className="par-avion h-[6px] w-full" aria-hidden="true" />
      {/* Minimal Header — Prominent Verified Sender Email, ZERO ads */}
      <header className="border-b border-air-deep bg-white px-4 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BrandMark className="h-6 w-6 shrink-0" cancelled={false} />
              <h1 className="truncate text-base font-bold text-ink sm:text-lg">
                {data.title}
              </h1>
            </div>
            <div
              className="mt-1 inline-flex flex-wrap items-center gap-1.5 rounded-[6px] border border-air-deep bg-air/40 px-2.5 py-1 text-xs font-semibold text-ink"
              data-testid="verified-sender-banner"
            >
              <MailCheck className="h-3.5 w-3.5 text-avion shrink-0" />
              <span>ผู้ส่งที่ยืนยันอีเมลแล้ว:</span>
              <span className="underline decoration-avion/50">{data.senderEmail}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data.fields.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={jumpToNextField}
                data-testid="guided-next-btn"
              >
                <span>ถัดไป</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <button
              type="button"
              onClick={() => setAbuseOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-air-deep px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>รายงานการใช้งานที่น่าสงสัย</span>
            </button>
          </div>
        </div>
      </header>

      {data.message && (
        <div className="mx-auto mt-3 max-w-4xl px-4">
          <div className="rounded-xl border border-air-deep bg-white px-4 py-3 text-sm text-ink-soft">
            <span className="font-bold text-ink">ข้อความจากผู้ส่ง: </span>
            {data.message}
          </div>
        </div>
      )}

      {/* Document stage */}
      <main className="mx-auto mt-4 max-w-4xl px-3 sm:px-4">
        {data.pageCount > 1 && (
          <div className="mx-auto mb-3 flex w-fit items-center gap-2 rounded-full border border-air-deep bg-white px-3 py-1 text-xs font-semibold">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span>
              หน้า {currentPage} จาก {data.pageCount}
            </span>
            <button
              type="button"
              disabled={currentPage >= data.pageCount}
              onClick={() =>
                setCurrentPage((p) => Math.min(data.pageCount, p + 1))
              }
              className="p-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <div
          dir="ltr"
          className="relative mx-auto max-w-[740px] rounded-[8px] bg-white shadow-sm ring-1 ring-air-deep"
        >
          <canvas ref={canvasRef} className="block h-auto w-full rounded-lg" />

          {pageFields.map((f) => {
            const filled = isFieldFilled(f);
            const active = activeFieldId === f.id;
            return (
              <div
                key={f.id}
                data-testid={`sign-field-${f.kind}`}
                onClick={() => {
                  setActiveFieldId(f.id);
                  if (
                    f.kind === "signature" ||
                    f.kind === "initials" ||
                    f.kind === "seal"
                  ) {
                    setSigModalKind(f.kind);
                    setSigModalOpen(true);
                  } else if (f.kind === "checkbox") {
                    setTextValues((prev) => ({
                      ...prev,
                      [f.id]: prev[f.id] === "false" ? "true" : "false",
                    }));
                  }
                }}
                style={{
                  left: `${f.x * 100}%`,
                  top: `${f.y * 100}%`,
                  width: `${f.w * 100}%`,
                  height: `${f.h * 100}%`,
                }}
                className={cn(
                  "absolute flex items-center justify-center rounded border-2 cursor-pointer transition-all",
                  filled
                    ? "border-avion bg-white/85"
                    : "border-amber-500 bg-amber-100/60 hover:bg-amber-100",
                  active && "ring-2 ring-avion/50"
                )}
              >
                {(f.kind === "signature" ||
                  f.kind === "initials" ||
                  f.kind === "seal") && (
                  <>
                    {sigValues[f.id]?.dataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sigValues[f.id].dataUrl}
                        alt={f.kind}
                        style={
                          f.kind === "seal"
                            ? { opacity: f.opacity ?? 0.9 }
                            : undefined
                        }
                        className="h-full w-full object-contain p-0.5"
                      />
                    ) : (
                      <span className="px-1 text-xs font-bold text-amber-900">
                        {f.label ||
                          (f.kind === "seal"
                            ? "แตะเพื่อประทับตรา"
                            : `แตะเพื่อ${f.kind === "initials" ? "ใส่ชื่อย่อ" : "เซ็นชื่อ"}`)}
                      </span>
                    )}
                  </>
                )}

                {(f.kind === "name" ||
                  f.kind === "text" ||
                  f.kind === "place" ||
                  f.kind === "date") && (
                  <input
                    value={textValues[f.id] || ""}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      setTextValues((prev) => ({
                        ...prev,
                        [f.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      f.kind === "name"
                        ? "ชื่อ-นามสกุล"
                        : f.kind === "date"
                          ? "วันที่"
                          : f.kind === "place"
                            ? "สถานที่ / Place"
                            : "พิมพ์ข้อความ"
                    }
                    className="h-full w-full bg-transparent px-1.5 text-xs font-medium text-ink focus:outline-none sm:text-sm"
                  />
                )}

                {f.kind === "thumb" && (
                  <span className="px-1 text-[10px] font-semibold text-ink-soft">
                    {f.label || "Thumb Impression"}
                  </span>
                )}

                {f.kind === "checkbox" && (
                  <span className="text-base font-bold text-ink">
                    {textValues[f.id] === "false" ? "" : "✓"}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Consent & Disclaimer */}
        <div className="mx-auto mt-6 max-w-[740px] rounded-2xl border border-air-deep bg-white p-5 shadow-xs">
          <label className="flex items-start gap-2.5 text-sm font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              data-testid="consent-checkbox"
              className="mt-0.5 h-4 w-4 accent-avion"
            />
            <span>
              ยินยอมใช้ลายมือชื่ออิเล็กทรอนิกส์ (I consent to use an electronic
              signature for this document)
            </span>
          </label>

          {submitErr && (
            <p
              role="alert"
              className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-red-600"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitErr}</span>
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {data.recipient.role === "approver" ? (
              <Button
                type="button"
                size="lg"
                disabled={submitting}
                onClick={() => void handleSubmit("approve")}
                data-testid="approve-submit-btn"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>อนุมัติ</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                disabled={submitting}
                onClick={() => void handleSubmit("sign")}
                data-testid="sign-submit-btn"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>เซ็นและยืนยัน</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={submitting}
              onClick={() => setDeclineOpen(true)}
              data-testid="decline-open-btn"
            >
              ไม่อนุมัติ / ปฏิเสธ
            </Button>

            <Badge variant="ink" className="ms-auto">
              ผู้รับ: {data.recipient.name} ({data.recipient.email})
            </Badge>
          </div>

          <p className="mt-4 border-t border-air-deep pt-3 text-[11px] leading-relaxed text-ink-soft">
            {SITE_CONFIG.brandName} ให้บริการลายมือชื่ออิเล็กทรอนิกส์อย่างง่าย
            (Simple Electronic Signature) ไม่ใช่ลายมือชื่อดิจิทัลแบบใบรับรอง
            ผู้ใช้งานมีหน้าที่ตรวจสอบความเหมาะสมตามข้อกำหนดทางกฎหมาย
          </p>
        </div>
      </main>

      {/* Signature Modal (3 tabs) */}
      <SignatureModal
        open={sigModalOpen}
        onOpenChange={setSigModalOpen}
        kind={sigModalKind}
        locale="th"
        onSelect={(asset) => {
          if (!activeFieldId) return;
          setSigValues((prev) => ({ ...prev, [activeFieldId]: asset }));
        }}
      />

      {/* Decline Modal */}
      <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ไม่อนุมัติ / ปฏิเสธเอกสาร</DialogTitle>
            <DialogDescription>
              กรุณาระบุเหตุผล ระบบจะแจ้งให้ผู้ส่งทราบและหยุดขั้นตอนการลงนามทันที
            </DialogDescription>
          </DialogHeader>
          <textarea
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="ระบุเหตุผลที่ปฏิเสธ..."
            className="w-full rounded-lg border border-air-deep p-3 text-sm"
            data-testid="decline-reason-input"
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeclineOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={submitting || !declineReason.trim()}
              onClick={() => void handleSubmit("decline")}
              data-testid="confirm-decline-btn"
            >
              ยืนยันการปฏิเสธ
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Abuse Report Modal */}
      <Dialog open={abuseOpen} onOpenChange={setAbuseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-700">
              <ShieldAlert className="h-5 w-5" />
              <span>รายงานการใช้งานที่น่าสงสัย</span>
            </DialogTitle>
            <DialogDescription>
              หากสงสัยว่าเป็นอีเมลหลอกลวงหรือสแปมจาก {data.senderEmail} กรุณาแจ้งให้ทีมงานตรวจสอบ
            </DialogDescription>
          </DialogHeader>
          {abuseDone ? (
            <p className="text-sm font-semibold text-avion-deep">
              ได้รับรายงานของคุณแล้ว ขอบคุณที่ช่วยรักษาความปลอดภัย
            </p>
          ) : (
            <>
              <textarea
                value={abuseReason}
                onChange={(e) => setAbuseReason(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="อธิบายลักษณะที่น่าสงสัย..."
                className="w-full rounded-lg border border-air-deep p-3 text-sm"
              />
              <div className="mt-4 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAbuseOpen(false)}
                >
                  ปิด
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={!abuseReason.trim()}
                  onClick={() => void handleAbuseSubmit()}
                >
                  ส่งรายงาน
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
