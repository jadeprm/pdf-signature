import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/admin-guard";
import { getAdminDbStats } from "@/lib/security/abuse-service";

export async function GET(request: Request) {
  const authRes = await requireAdminUser(request);
  if (!authRes.ok) return authRes.response;

  const stats = await getAdminDbStats();
  return NextResponse.json(stats, {
    headers: { "cache-control": "private, no-store" },
  });
}
