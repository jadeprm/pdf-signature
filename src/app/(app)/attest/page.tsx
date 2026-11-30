import type { Metadata } from "next";
import { resolveLocale } from "@/lib/i18n";
import { LocaleFontLoader } from "@/components/layout/LocaleFontLoader";
import { AttestationComposer } from "@/components/pdf/AttestationComposer";
import type { AttestationPreset } from "@/lib/pdf/attestation";

export const metadata: Metadata = {
  title: "On-Device Copy Attestation",
  robots: { index: false, follow: false },
};

export default async function AttestPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const locale = resolveLocale(sp.lang);
  const preset: AttestationPreset =
    sp.mode === "pakistan" || sp.mode === "bangladesh"
      ? sp.mode
      : locale === "ur"
        ? "pakistan"
        : locale === "bn"
          ? "bangladesh"
          : "india";

  return (
    <>
      <LocaleFontLoader locale={locale} />
      <AttestationComposer locale={locale} initialPreset={preset} />
    </>
  );
}
