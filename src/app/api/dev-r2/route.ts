import { NextResponse } from "next/server";
import {
  getObjectBytes,
  isR2Configured,
  putObjectBytes,
  verifyLocalR2Signature,
} from "@/lib/storage/r2";

/**
 * Local dev/test presigned URL target ONLY.
 * Strictly disabled in production or when real Cloudflare R2 is configured.
 */
function guardLocalOnly(): NextResponse | null {
  if (process.env.NODE_ENV === "production" || isR2Configured()) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return null;
}

export async function PUT(request: Request) {
  const blocked = guardLocalOnly();
  if (blocked) return blocked;

  const url = new URL(request.url);
  const key = url.searchParams.get("key") || "";
  const exp = Number(url.searchParams.get("exp") || 0);
  const sig = url.searchParams.get("sig") || "";

  if (!key || !verifyLocalR2Signature("PUT", key, exp, sig)) {
    return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 403 });
  }

  const bytes = new Uint8Array(await request.arrayBuffer());
  const contentType =
    request.headers.get("content-type") === "image/png"
      ? "image/png"
      : "application/pdf";
  await putObjectBytes(key, bytes, contentType);
  return new NextResponse(null, { status: 200 });
}

export async function GET(request: Request) {
  const blocked = guardLocalOnly();
  if (blocked) return blocked;

  const url = new URL(request.url);
  const key = url.searchParams.get("key") || "";
  const exp = Number(url.searchParams.get("exp") || 0);
  const sig = url.searchParams.get("sig") || "";
  const filename = url.searchParams.get("filename");
  const inline = url.searchParams.get("inline") === "1";

  if (!key || !verifyLocalR2Signature("GET", key, exp, sig)) {
    return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 403 });
  }

  try {
    const bytes = await getObjectBytes(key);
    const contentType = key.endsWith(".png") ? "image/png" : "application/pdf";
    const headers: Record<string, string> = {
      "content-type": contentType,
      "cache-control": "private, no-store",
    };
    if (filename) {
      headers["content-disposition"] = `${
        inline ? "inline" : "attachment"
      }; filename="${filename.replace(/["\\\r\n]/g, "")}"`;
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return new NextResponse(copy.buffer, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
