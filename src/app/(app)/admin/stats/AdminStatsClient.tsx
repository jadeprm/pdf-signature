"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, Database, Loader2 } from "lucide-react";
import type { AdminDbStats } from "@/lib/security/abuse-service";
import { Badge } from "@/components/ui/badge";

function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

export function AdminStatsClient() {
  const [stats, setStats] = React.useState<AdminDbStats | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/stats", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setError("ไม่มีสิทธิ์เข้าถึงหน้าสถิติฐานข้อมูล (ADMIN_EMAILS)");
          return;
        }
        setStats((await res.json()) as AdminDbStats);
      })
      .catch(() => {
        if (active) setError("โหลดสถิติไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="font-bold text-red-700">{error}</p>
        <Link href="/admin" className="mt-4 inline-block text-sm underline">
          Back to Admin
        </Link>
      </main>
    );
  }

  const pct = Math.min(100, Math.round(stats.usageRatio * 1000) / 10);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Admin Console</span>
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Database className="h-6 w-6 text-teal-700" />
          <span>Postgres Database Budget Stats</span>
        </h1>
        <Badge variant={stats.warningThresholdReached ? "red" : "teal"}>
          {formatBytes(stats.dbSizeBytes)} / {stats.dbSizeLimitMb} MB ({pct}%)
        </Badge>
      </div>

      {stats.warningThresholdReached && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Warning: Database usage exceeded 70% of DB_SIZE_LIMIT_MB (
            {stats.dbSizeLimitMb} MB). Run maintenance cron or review retention.
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
            <tr>
              <th className="px-4 py-3">Table</th>
              <th className="px-4 py-3 text-right">Rows</th>
              <th className="px-4 py-3 text-right">Table Size</th>
              <th className="px-4 py-3 text-right">Indexes</th>
              <th className="px-4 py-3 text-right">Total (pg_total_relation_size)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {stats.tables.map((t) => (
              <tr key={t.tableName}>
                <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-900">
                  {t.tableName}
                </td>
                <td className="px-4 py-2.5 text-right text-slate-700">
                  {t.rowCount.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 text-right text-slate-700">
                  {formatBytes(t.tableBytes)}
                </td>
                <td className="px-4 py-2.5 text-right text-slate-700">
                  {formatBytes(t.indexBytes)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                  {formatBytes(t.totalBytes)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
