import type { Metadata } from "next";
import { requireServerPageSession } from "@/lib/auth/session-guard";
import { ServiceUnavailableView } from "@/components/layout/ServiceUnavailableView";
import { AdminStatsClient } from "./AdminStatsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin DB Stats",
  robots: { index: false, follow: false },
};

export default async function AdminStatsPage() {
  const guard = await requireServerPageSession("/admin/stats");
  if (guard.status === "unavailable") return <ServiceUnavailableView />;
  return <AdminStatsClient />;
}
