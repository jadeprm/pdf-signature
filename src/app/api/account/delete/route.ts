import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { deleteUserAccountAndData } from "@/lib/documents/manage-service";

/**
 * PDPA Data-Subject Deletion ("ลบบัญชีและข้อมูลทั้งหมด").
 */
export async function POST(request: Request) {
  const authRes = await requireAuthenticatedUser(request);
  if (!authRes.ok) return authRes.response;

  const result = await deleteUserAccountAndData(authRes.user.id);
  const res = NextResponse.json({ ok: true, ...result });
  res.cookies.delete("better-auth.session_token");
  return res;
}
