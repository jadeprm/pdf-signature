import { NextResponse } from "next/server";

/**
 * Serves /ads.txt derived from NEXT_PUBLIC_ADSENSE_PUBLISHER_ID.
 * Format: google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
 */
export function GET() {
  const raw = (process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || "").trim();
  const normalized = raw.replace(/^ca-/i, "");
  const body = normalized
    ? `google.com, ${normalized}, DIRECT, f08c47fec0942fa0\n`
    : "# Configure NEXT_PUBLIC_ADSENSE_PUBLISHER_ID (e.g. ca-pub-XXXXXXXXXXXXXXXX)\n";

  return new NextResponse(body, {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
