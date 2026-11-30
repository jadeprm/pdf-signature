"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  RefreshCw,
  Ban,
  Pencil,
  Loader2,
  Clock,
  AlertCircle,
  CheckCircle2,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ShareLinkDialog } from "@/components/share/ShareLinkDialog";
import { formatBangkokDateTime } from "@/lib/pdf/dates";

interface DetailResponse {
  document: {
    id: string;
    title: string;
    message: string;
    status: string;
    orderMode: string;
    pageCount: number;
    originalSha256: string;
    finalSha256: string | null;
    hasFinal: boolean;
    expiresAt: string;
    createdAt: string;
    completedAt: string | null;
    declinedAt: string | null;
    voidedAt: string | null;
  };
  recipients: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    signingOrder: number;
    status: string;
    viewedAt: string | null;
    actedAt: string | null;
    declineReason: string | null;
  }>;
  timeline: Array<{
    id: string;
    eventType: string;
    actorEmail: string | null;
    ip: string | null;
    createdAt: string;
  }>;
}

export function DocumentDetailClient({ id }: { id: string }) {
  const [data, setData] = React.useState<DetailResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [editingRecId, setEditingRecId] = React.useState<string | null>(null);
  const [editEmail, setEditEmail] = React.useState("");
  const [shareOpen, setShareOpen] = React.useState(false);

  const [reloadTick, setReloadTick] = React.useState(0);
  const triggerReload = React.useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/documents/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setError("ไม่พบเอกสารหรือไม่มีสิทธิ์เข้าถึง");
          return;
        }
        const json = (await res.json()) as DetailResponse;
        if (!active) return;
        setError(null);
        setData(json);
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
  }, [id, reloadTick]);

  const triggerDownload = async (kind: "original" | "final" | "audit") => {
    if (kind === "audit") {
      window.open(
        `/api/documents/${encodeURIComponent(id)}/download?kind=audit`,
        "_blank"
      );
      return;
    }
    const res = await fetch(
      `/api/documents/${encodeURIComponent(id)}/download?kind=${kind}`
    );
    if (!res.ok) {
      setError("ไม่สามารถสร้างลิงก์ดาวน์โหลดได้");
      return;
    }
    const json = (await res.json()) as { url: string };
    window.open(json.url, "_blank");
  };

  const handleResend = async (recipientId: string) => {
    setNotice(null);
    const res = await fetch(`/api/documents/${encodeURIComponent(id)}/resend`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ recipientId }),
    });
    if (res.ok) {
      setNotice("ส่งอีเมลแจ้งลงนามซ้ำเรียบร้อยแล้ว");
      triggerReload();
    } else {
      setError("ไม่สามารถส่งซ้ำได้");
    }
  };

  const handleSaveEmail = async (recipientId: string) => {
    setNotice(null);
    const res = await fetch(
      `/api/documents/${encodeURIComponent(id)}/recipients/${encodeURIComponent(recipientId)}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: editEmail }),
      }
    );
    if (res.ok) {
      setEditingRecId(null);
      setNotice("แก้ไขอีเมลผู้รับและส่งลิงก์ใหม่เรียบร้อยแล้ว");
      triggerReload();
    } else {
      setError("ไม่สามารถแก้ไขอีเมลได้");
    }
  };

  const handleVoid = async () => {
    if (!confirm("ต้องการยกเลิกคำขอเอกสารนี้ใช่หรือไม่?")) return;
    const res = await fetch(`/api/documents/${encodeURIComponent(id)}/void`, {
      method: "POST",
    });
    if (res.ok) {
      setNotice("ยกเลิกเอกสารเรียบร้อยแล้ว");
      triggerReload();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-avion" />
      </div>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
        <p className="mt-3 font-bold text-ink">{error}</p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-sm font-semibold text-avion underline"
        >
          กลับแดชบอร์ด
        </Link>
      </main>
    );
  }

  const { document: doc, recipients, timeline } = data;
  const active = doc.status === "sent" || doc.status === "in_progress";

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-avion"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>กลับแดชบอร์ด</span>
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-air-deep bg-white p-6 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-ink">{doc.title}</h1>
            <Badge
              variant={
                doc.status === "completed"
                  ? "avion"
                  : doc.status === "declined"
                    ? "red"
                    : "amber"
              }
              data-testid="detail-status-badge"
            >
              {doc.status}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            ID: {doc.id} • SHA-256 ต้นฉบับ: {doc.originalSha256.slice(0, 16)}…
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void triggerDownload("original")}
          >
            <Download className="h-3.5 w-3.5" />
            ต้นฉบับ
          </Button>
          {doc.hasFinal && (
            <Button
              type="button"
              size="sm"
              onClick={() => void triggerDownload("final")}
              data-testid="download-final-btn"
            >
              <Download className="h-3.5 w-3.5" />
              ฉบับสมบูรณ์
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void triggerDownload("audit")}
          >
            <Download className="h-3.5 w-3.5" />
            ประวัติการลงนาม
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            data-testid="detail-share-btn"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="h-3.5 w-3.5" />
            แชร์ลิงก์
          </Button>
          {active && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => void handleVoid()}
            >
              <Ban className="h-3.5 w-3.5" />
              ยกเลิกเอกสาร
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-air-deep bg-air/40 p-3 text-sm text-ink">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Recipients */}
      <section className="mt-6 rounded-2xl border border-air-deep bg-white p-6">
        <h2 className="text-base font-bold text-ink">ผู้รับเอกสาร</h2>
        <div className="mt-3 space-y-3">
          {recipients.map((r) => {
            const canEdit =
              active &&
              r.role !== "cc" &&
              !r.actedAt &&
              r.status !== "signed" &&
              r.status !== "approved" &&
              r.status !== "declined";
            return (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-air-deep bg-envelope p-3.5"
              >
                <div>
                  <p className="font-bold text-ink">
                    {r.name}{" "}
                    <span className="text-xs font-normal text-ink-soft">
                      ({r.role})
                    </span>
                  </p>
                  {editingRecId === r.id ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <Input
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="h-8 w-64"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleSaveEmail(r.id)}
                      >
                        บันทึก
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingRecId(null)}
                      >
                        ยกเลิก
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-ink-soft">{r.email}</p>
                  )}
                  {r.declineReason && (
                    <p className="mt-1 text-xs font-semibold text-red-700">
                      เหตุผลที่ปฏิเสธ: {r.declineReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={r.status === "signed" || r.status === "approved" ? "avion" : r.status === "declined" ? "red" : "ink"}>
                    {r.status}
                  </Badge>
                  {canEdit && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleResend(r.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        ส่งซ้ำ
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingRecId(r.id);
                          setEditEmail(r.email);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        แก้อีเมล
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Timeline */}
      <section className="mt-6 rounded-2xl border border-air-deep bg-white p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <Clock className="h-4 w-4 text-avion" />
          <span>ประวัติเหตุการณ์ (Timeline)</span>
        </h2>
        <ol className="mt-4 space-y-3 border-s-2 border-air-deep ps-4">
          {timeline.map((ev) => (
            <li key={ev.id} className="text-sm">
              <p className="font-semibold text-ink">
                {ev.eventType} {ev.actorEmail ? `— ${ev.actorEmail}` : ""}
              </p>
              <p className="text-xs text-ink-soft">
                {formatBangkokDateTime(ev.createdAt)}
                {ev.ip ? ` • IP: ${ev.ip}` : ""}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <ShareLinkDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        locale="th"
        title={doc.title}
        url={
          typeof window !== "undefined"
            ? `${window.location.origin}/dashboard/${doc.id}`
            : `/dashboard/${doc.id}`
        }
      />
    </main>
  );
}
