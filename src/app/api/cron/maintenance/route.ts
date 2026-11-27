import { NextResponse } from "next/server";
import { runDailyMaintenance } from "@/lib/cron/maintenance";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const summary = await runDailyMaintenance(
    new Date(),
    new URL(request.url).origin
  );
  return NextResponse.json({ ok: true, summary });
}

export async function POST(request: Request) {
  return GET(request);
}
