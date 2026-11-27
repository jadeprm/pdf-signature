import type { Metadata } from "next";
import { requireServerPageSession } from "@/lib/auth/session-guard";
import { ServiceUnavailableView } from "@/components/layout/ServiceUnavailableView";
import { NewRequestClient } from "./NewRequestClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New Signature Request",
  robots: { index: false, follow: false },
};

export default async function NewRequestPage() {
  const guard = await requireServerPageSession("/dashboard/new");
  if (guard.status === "unavailable") return <ServiceUnavailableView />;
  return <NewRequestClient />;
}
