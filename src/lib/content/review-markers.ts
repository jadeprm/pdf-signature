/**
 * Helpers for handling [[LEGAL REVIEW ...]] and [[REVIEW ...]] markers safely:
 * - Markers NEVER render publicly unless SHOW_REVIEW_MARKERS === "true" (local/preview).
 * - In production, any page that still contains a review marker is treated as
 *   `draft: true` (noindex, zero ads, excluded from sitemap).
 */

export const REVIEW_MARKER_RE = /\[\[(?:LEGAL\s+)?REVIEW[^\]]*\]\]/gi;

export function shouldShowReviewMarkers(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return env.SHOW_REVIEW_MARKERS === "true";
}

export function hasReviewMarkers(text: string): boolean {
  REVIEW_MARKER_RE.lastIndex = 0;
  return REVIEW_MARKER_RE.test(text);
}

export function extractReviewMarkers(text: string): string[] {
  const matches = text.match(REVIEW_MARKER_RE);
  return matches ? Array.from(matches) : [];
}

/**
 * Strips review markers for public rendering without leaving ugly dangling
 * spaces or empty markdown blockquotes.
 */
export function stripReviewMarkers(text: string): string {
  return text
    .replace(REVIEW_MARKER_RE, "")
    .replace(/^>\s*(?:Note|Disclaimer|Legal notice|หมายเหตุ|หมายเหตุทางกฎหมาย|ข้อสงวนสิทธิ์ทางกฎหมาย):\s*$/gim, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function formatCopyRespectingMarkers(
  text: string,
  env: NodeJS.ProcessEnv = process.env
): string {
  return shouldShowReviewMarkers(env) ? text : stripReviewMarkers(text);
}

/**
 * In production, any page containing unreviewed markers is forced to draft=true
 * (noindex, zero ads, excluded from sitemap) even if its draft flag was flipped.
 */
export function effectiveIsDraft(
  declaredDraft: boolean,
  containsReviewMarkers: boolean,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  if (declaredDraft) return true;
  if (containsReviewMarkers && env.NODE_ENV === "production") return true;
  return false;
}
