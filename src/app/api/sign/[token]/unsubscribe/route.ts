import { NextResponse } from "next/server";
import { unsubscribeRecipientReminders } from "@/lib/documents/signing-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ok = await unsubscribeRecipientReminders(token);
  const html = ok
    ? `<!doctype html><html lang="th"><meta charset="utf-8"><body style="font-family:sans-serif;max-width:480px;margin:48px auto;padding:16px"><h2>ยกเลิกอีเมลแจ้งเตือนเรียบร้อยแล้ว</h2><p>คุณจะไม่ได้รับอีเมลแจ้งเตือนสำหรับเอกสารนี้อีกต่อไป (ลิงก์ลงนามเดิมยังใช้งานได้หากต้องการ)</p></body></html>`
    : `<!doctype html><html lang="th"><meta charset="utf-8"><body style="font-family:sans-serif;max-width:480px;margin:48px auto;padding:16px"><h2>ไม่พบลิงก์หรือลิงก์หมดอายุแล้ว</h2></body></html>`;

  return new NextResponse(html, {
    status: ok ? 200 : 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
