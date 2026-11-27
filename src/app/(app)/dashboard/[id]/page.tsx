import type { Metadata } from "next";
import { DocumentDetailClient } from "./DocumentDetailClient";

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
  return <DocumentDetailClient id={id} />;
}
