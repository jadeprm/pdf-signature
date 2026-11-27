import type { Metadata } from "next";
import { requireServerPageSession } from "@/lib/auth/session-guard";
import { ServiceUnavailableView } from "@/components/layout/ServiceUnavailableView";
import { AdminClient } from "./AdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Moderation",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const guard = await requireServerPageSession("/admin");
  if (guard.status === "unavailable") return <ServiceUnavailableView />;
  return <AdminClient />;
}
