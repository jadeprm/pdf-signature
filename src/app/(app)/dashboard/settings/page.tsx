import type { Metadata } from "next";
import { requireServerPageSession } from "@/lib/auth/session-guard";
import { ServiceUnavailableView } from "@/components/layout/ServiceUnavailableView";
import { SettingsClient } from "./SettingsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const guard = await requireServerPageSession("/dashboard/settings");
  if (guard.status === "unavailable") return <ServiceUnavailableView />;
  return <SettingsClient />;
}
