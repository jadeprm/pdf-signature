import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveLocale } from "@/lib/i18n";
import { getTool, TOOLS } from "@/lib/pdf-tools/registry";
import { ToolWorkspace } from "@/components/pdf-tools/ToolWorkspace";

export const metadata: Metadata = {
  title: "PDF tools",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return TOOLS.map((t) => ({ tool: t.id }));
}

export default async function ToolWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ tool: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ tool: toolId }, sp] = await Promise.all([params, searchParams]);
  const tool = getTool(toolId);
  if (!tool) notFound();
  return <ToolWorkspace tool={tool} initialLang={resolveLocale(sp.lang)} />;
}
