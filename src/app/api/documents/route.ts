import { and, desc, eq, ilike } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { documents, recipients } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import {
  createDocumentInputSchema,
  createDraftDocument,
} from "@/lib/documents/service";
import { getUserSendQuota } from "@/lib/security/quota";
import { extractClientIp } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  const authRes = await requireAuthenticatedUser(request);
  if (!authRes.ok) return authRes.response;

  try {
    const url = new URL(request.url);
    const statusFilter = url.searchParams.get("status");
    const search = url.searchParams.get("q")?.trim();

    const db = getDb();
    const conditions = [eq(documents.ownerId, authRes.user.id)];
    if (
      statusFilter &&
      [
        "draft",
        "sent",
        "in_progress",
        "completed",
        "declined",
        "expired",
        "voided",
      ].includes(statusFilter)
    ) {
      conditions.push(eq(documents.status, statusFilter));
    }
    if (search) {
      conditions.push(ilike(documents.title, `%${search}%`));
    }

    const rows = await db
      .select({
        id: documents.id,
        title: documents.title,
        status: documents.status,
        orderMode: documents.orderMode,
        pageCount: documents.pageCount,
        expiresAt: documents.expiresAt,
        createdAt: documents.createdAt,
        completedAt: documents.completedAt,
        declinedAt: documents.declinedAt,
      })
      .from(documents)
      .where(and(...conditions))
      .orderBy(desc(documents.createdAt))
      .limit(100);

    const enriched = await Promise.all(
      rows.map(async (doc) => {
        const recs = await db
          .select({
            role: recipients.role,
            status: recipients.status,
          })
          .from(recipients)
          .where(eq(recipients.documentId, doc.id));
        const actionable = recs.filter((r) => r.role !== "cc");
        const done = actionable.filter(
          (r) => r.status === "signed" || r.status === "approved"
        ).length;
        return {
          ...doc,
          signedCount: done,
          totalSigners: actionable.length,
        };
      })
    );

    const quota = await getUserSendQuota(authRes.user.id);
    return NextResponse.json({
      documents: enriched,
      quota,
      user: {
        email: authRes.user.email,
        name: authRes.user.name,
        emailVerified: authRes.user.emailVerified,
      },
    });
  } catch (err) {
    console.error(
      "[api/documents GET] failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return NextResponse.json(
      { error: "SERVICE_UNAVAILABLE" },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const authRes = await requireAuthenticatedUser(request, {
    requireVerifiedEmail: true,
  });
  if (!authRes.ok) return authRes.response;

  try {
    const rl = await checkRateLimit({
      scope: "create_doc",
      identifier: authRes.user.id,
      limit: 30,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const parsed = createDocumentInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    const result = await createDraftDocument({
      ownerId: authRes.user.id,
      ownerEmail: authRes.user.email,
      input: parsed.data,
      ip: extractClientIp(request.headers),
      userAgent: request.headers.get("user-agent"),
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        id: result.documentId,
        pageCount: result.pageCount,
        originalSha256: result.originalSha256,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error(
      "[api/documents POST] failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return NextResponse.json(
      { error: "SERVICE_UNAVAILABLE" },
      { status: 503 }
    );
  }
}
