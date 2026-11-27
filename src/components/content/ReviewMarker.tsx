import { shouldShowReviewMarkers } from "@/lib/content/review-markers";

/**
 * Renders an editorial/legal review callout ONLY when SHOW_REVIEW_MARKERS=true
 * (local/preview). Returns null in production so markers never leak publicly.
 */
export function ReviewMarker({ text }: { text: string }) {
  if (!shouldShowReviewMarkers()) return null;
  return (
    <p
      data-testid="review-marker"
      className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
    >
      {text}
    </p>
  );
}
