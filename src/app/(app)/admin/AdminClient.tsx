"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlert, Ban, Database, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface AdminData {
  reports: Array<{
    id: string;
    documentId: string | null;
    senderEmail: string | null;
    reporterEmail: string | null;
    reason: string;
    status: string;
    createdAt: string;
  }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
    abuseCount: number;
    suspendedAt: string | null;
  }>;
  blockedDomains: Array<{
    domain: string;
    reason: string | null;
    blockedBy: string | null;
  }>;
}

export function AdminClient() {
  const [data, setData] = React.useState<AdminData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [domainInput, setDomainInput] = React.useState("");
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/reports", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setError("ไม่มีสิทธิ์เข้าถึงหน้าผู้ดูแลระบบ (ต้องอยู่ใน ADMIN_EMAILS)");
          return;
        }
        setError(null);
        setData((await res.json()) as AdminData);
      })
      .catch(() => {
        if (active) setError("โหลดข้อมูลไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  const reload = () => setTick((t) => t + 1);

  const toggleSuspend = async (userId: string, suspend: boolean) => {
    await fetch(`/api/admin/users/${encodeURIComponent(userId)}/suspend`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ suspend }),
    });
    reload();
  };

  const addDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainInput.trim()) return;
    await fetch("/api/admin/domains", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ domain: domainInput.trim() }),
    });
    setDomainInput("");
    reload();
  };

  const removeDomain = async (domain: string) => {
    await fetch(`/api/admin/domains?domain=${encodeURIComponent(domain)}`, {
      method: "DELETE",
    });
    reload();
  };

  const markReport = async (id: string, status: "reviewed" | "dismissed") => {
    await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    reload();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
        <p className="mt-3 font-bold text-slate-900">{error}</p>
        <Link
          href="/th"
          className="mt-4 inline-block text-sm font-semibold text-teal-700 underline"
        >
          กลับหน้าแรก
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">
          Admin Moderation Console
        </h1>
        <Link
          href="/admin/stats"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Database className="h-4 w-4 text-teal-700" />
          <span>DB Stats (/admin/stats)</span>
        </Link>
      </div>

      {/* Abuse Reports */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">
          Abuse Reports ({data.reports.length})
        </h2>
        <div className="mt-3 space-y-3">
          {data.reports.length === 0 ? (
            <p className="text-sm text-slate-500">No abuse reports.</p>
          ) : (
            data.reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={r.status === "open" ? "red" : "slate"}
                    >
                      {r.status}
                    </Badge>
                    <span className="font-bold text-slate-900">
                      Sender: {r.senderEmail || "unknown"}
                    </span>
                  </div>
                  <p className="text-slate-700">{r.reason}</p>
                  <p className="text-xs text-slate-500">
                    Doc: {r.documentId || "-"} • Reporter:{" "}
                    {r.reporterEmail || "-"}
                  </p>
                </div>
                {r.status === "open" && (
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void markReport(r.id, "reviewed")}
                    >
                      Mark Reviewed
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void markReport(r.id, "dismissed")}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Users & Suspension */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">Users</h2>
        <div className="mt-3 space-y-2">
          {data.users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {u.email}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    (reports: {u.abuseCount})
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {u.suspendedAt && <Badge variant="red">Suspended</Badge>}
                <Button
                  type="button"
                  size="sm"
                  variant={u.suspendedAt ? "outline" : "destructive"}
                  onClick={() => void toggleSuspend(u.id, !u.suspendedAt)}
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>{u.suspendedAt ? "Unsuspend" : "Suspend"}</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Blocked Domains */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">
          Blocked Sender Email Domains
        </h2>
        <form onSubmit={(e) => void addDomain(e)} className="mt-3 flex gap-2">
          <Input
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="spam-domain.example"
            className="max-w-sm"
          />
          <Button type="submit" size="sm">
            Block Domain
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.blockedDomains.map((d) => (
            <span
              key={d.domain}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800"
            >
              <span>{d.domain}</span>
              <button
                type="button"
                aria-label={`Unblock ${d.domain}`}
                onClick={() => void removeDomain(d.domain)}
                className="hover:text-red-950 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
