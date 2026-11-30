"use client";

import * as React from "react";
import { FilePlus2, Loader2 } from "lucide-react";
import type { Locale } from "@/config/site";
import { savePendingPdf } from "@/lib/storage/idb";
import { Button } from "@/components/ui/button";

interface TemplateLaunchButtonProps {
  locale: Locale;
  filename: string;
  heading: string;
  subtitle: string;
  lines: string[];
  label?: string;
}

/**
 * Generates a clean A4 skeleton PDF purely in the browser via `pdf-lib`,
 * stores it in IndexedDB, and navigates cleanly to `/editor?lang=<locale>`
 * so marketing scripts never persist into the signing workspace.
 */
export function TemplateLaunchButton({
  locale,
  filename,
  heading,
  subtitle,
  lines,
  label = "Open skeleton PDF in Editor (On-device)",
}: TemplateLaunchButtonProps) {
  const [busy, setBusy] = React.useState(false);

  const handleOpen = async () => {
    setBusy(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([595.28, 841.89]);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const regular = await pdf.embedFont(StandardFonts.Helvetica);

      const safeAscii = (s: string) => s.replace(/[^\x20-\x7E]/g, " ");

      page.drawText(safeAscii(heading), {
        x: 48,
        y: 770,
        size: 15,
        font: bold,
        color: rgb(0.08, 0.13, 0.24),
      });
      page.drawText(safeAscii(subtitle), {
        x: 48,
        y: 748,
        size: 9.5,
        font: regular,
        color: rgb(0.23, 0.29, 0.41),
      });
      page.drawLine({
        start: { x: 48, y: 736 },
        end: { x: 547, y: 736 },
        thickness: 0.8,
        color: rgb(0.78, 0.84, 0.92),
      });

      let y = 706;
      for (const line of lines) {
        if (line.trim()) {
          page.drawText(safeAscii(line), {
            x: 48,
            y,
            size: 11,
            font: regular,
            color: rgb(0.08, 0.13, 0.24),
          });
        }
        y -= 28;
      }

      const bytes = await pdf.save({ useObjectStreams: false });
      await savePendingPdf(filename, new Uint8Array(bytes));
      // Full-page nav clears any marketing scripts before entering /editor
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/editor?lang=${encodeURIComponent(locale)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      size="lg"
      disabled={busy}
      data-testid="launch-template-editor-btn"
      onClick={() => void handleOpen()}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <FilePlus2 className="h-4 w-4" />
      )}
      <span>{label}</span>
    </Button>
  );
}
