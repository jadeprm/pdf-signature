import { AlertTriangle } from "lucide-react";

/**
 * Displayed at the top of every `draft: true` article, tool landing page, or
 * legal page until the site owner reviews all copy & [[LEGAL REVIEW]] markers
 * and flips `draft: false`. Draft pages show zero ads and are excluded from sitemap.
 */
export function DraftBanner({ isDraft }: { isDraft: boolean }) {
  if (!isDraft) return null;

  return (
    <div
      role="status"
      data-testid="draft-review-banner"
      className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-bold text-amber-950"
    >
      <span className="inline-flex items-center gap-1.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
        <span>
          รอตรวจโดยเจ้าของเว็บ (Draft — excluded from sitemap, zero ads shown
          until reviewed and set to draft: false)
        </span>
      </span>
    </div>
  );
}
