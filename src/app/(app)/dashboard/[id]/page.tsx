import type { Metadata } from "next";
import { requireServerPageSession } from "@/lib/auth/session-guard";
import { ServiceUnavailableView } from "@/components/layout/ServiceUnavailableView";
import { DocumentDetailClient } from "./DocumentDetailClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Document Detail",
  robots: { index: false, follow: false },
};

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const guard = await requireServerPageSession(`/dashboard/${id}`);
  if (guard.status === "unavailable") return <ServiceUnavailableView />;
  return <DocumentDetailClient id={id} />;
}
