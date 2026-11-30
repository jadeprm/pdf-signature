import * as React from "react";
import { Button, Text } from "@react-email/components";
import { BaseEmailLayout } from "./BaseLayout";

const ctaStyle = {
  backgroundColor: "#14213d",
  color: "#f7f9fc",
  borderRadius: "6px",
  padding: "12px 20px",
  fontSize: "14px",
  fontWeight: 700,
  textDecoration: "none",
  display: "inline-block",
  marginTop: "10px",
  marginBottom: "10px",
};

const msgStyle = {
  backgroundColor: "#f7f9fc",
  borderLeft: "3px solid #1d3f8f",
  padding: "10px 12px",
  margin: "12px 0",
  fontSize: "13px",
  color: "#14213d",
  whiteSpace: "pre-wrap" as const,
};

export function MagicLinkEmail({ url }: { url: string }) {
  return (
    <BaseEmailLayout preview="ลิงก์เข้าสู่ระบบ / Sign-in link">
      <Text>
        แตะปุ่มด้านล่างเพื่อเข้าสู่ระบบ (ลิงก์หมดอายุภายใน 10 นาที)
        <br />
        Click below to sign in (link expires in 10 minutes):
      </Text>
      <Button href={url} style={ctaStyle}>
        เข้าสู่ระบบ / Sign in
      </Button>
      <Text style={{ fontSize: "12px", color: "#64748b" }}>
        หากคุณไม่ได้ขอเข้าสู่ระบบ สามารถละเว้นอีเมลนี้ได้
      </Text>
    </BaseEmailLayout>
  );
}

export function OtpEmail({
  code,
  documentTitle,
  senderEmail,
}: {
  code: string;
  documentTitle: string;
  senderEmail: string;
}) {
  return (
    <BaseEmailLayout
      preview={`รหัสยืนยัน OTP: ${code}`}
      senderEmail={senderEmail}
      documentTitle={documentTitle}
    >
      <Text>
        รหัสยืนยันตัวตน (OTP) สำหรับเปิดลงนามเอกสาร (หมดอายุใน 10 นาที):
        <br />
        Your one-time verification code (expires in 10 minutes):
      </Text>
      <Text
        style={{
          fontSize: "28px",
          fontWeight: 700,
          letterSpacing: "6px",
          color: "#0f172a",
        }}
      >
        {code}
      </Text>
    </BaseEmailLayout>
  );
}

export function ActionInviteEmail({
  kind,
  recipientName,
  senderEmail,
  documentTitle,
  message,
  actionUrl,
  expiresLabel,
  abuseUrl,
  unsubscribeUrl,
}: {
  kind: "request" | "approval_request" | "your_turn" | "reminder";
  recipientName: string;
  senderEmail: string;
  documentTitle: string;
  message?: string;
  actionUrl: string;
  expiresLabel: string;
  abuseUrl: string;
  unsubscribeUrl: string;
}) {
  const headings: Record<typeof kind, { th: string; en: string; btn: string }> =
    {
      request: {
        th: `คุณได้รับคำขอลงนามเอกสาร "${documentTitle}"`,
        en: `You have been asked to sign "${documentTitle}"`,
        btn: "เปิดเอกสารเพื่อลงนาม / Review & Sign",
      },
      approval_request: {
        th: `คุณได้รับคำขออนุมัติเอกสาร "${documentTitle}"`,
        en: `You have been asked to approve "${documentTitle}"`,
        btn: "เปิดเอกสารเพื่ออนุมัติ / Review & Approve",
      },
      your_turn: {
        th: `ถึงคิวของคุณในการลงนาม/อนุมัติ "${documentTitle}"`,
        en: `It is now your turn on "${documentTitle}"`,
        btn: "เปิดเอกสาร / Open Document",
      },
      reminder: {
        th: `แจ้งเตือน: เอกสาร "${documentTitle}" รอการดำเนินการจากคุณ`,
        en: `Reminder: "${documentTitle}" is waiting for your action`,
        btn: "ดำเนินการตอนนี้ / Complete Now",
      },
    };
  const copy = headings[kind];

  return (
    <BaseEmailLayout
      preview={copy.th}
      senderEmail={senderEmail}
      documentTitle={documentTitle}
      abuseUrl={abuseUrl}
      unsubscribeUrl={unsubscribeUrl}
    >
      <Text>เรียนคุณ {recipientName} / Hello {recipientName},</Text>
      <Text>
        {copy.th}
        <br />
        {copy.en}
      </Text>
      {message && <Text style={msgStyle}>{message}</Text>}
      <Button href={actionUrl} style={ctaStyle}>
        {copy.btn}
      </Button>
      <Text style={{ fontSize: "12px", color: "#475569" }}>
        ไม่ต้องสมัครสมาชิก • ลิงก์นี้ใช้ได้ครั้งเดียวและหมดอายุวันที่ {expiresLabel}
        <br />
        No account required • Single-use link expires on {expiresLabel}
      </Text>
    </BaseEmailLayout>
  );
}

export function DeclinedEmail({
  senderEmail,
  documentTitle,
  declinedByName,
  declinedByEmail,
  reason,
  dashboardUrl,
  abuseUrl,
}: {
  senderEmail: string;
  documentTitle: string;
  declinedByName: string;
  declinedByEmail: string;
  reason: string;
  dashboardUrl: string;
  abuseUrl: string;
}) {
  return (
    <BaseEmailLayout
      preview={`เอกสาร "${documentTitle}" ถูกปฏิเสธ`}
      senderEmail={senderEmail}
      documentTitle={documentTitle}
      abuseUrl={abuseUrl}
    >
      <Text>
        {declinedByName} ({declinedByEmail}) ได้ปฏิเสธเอกสาร &ldquo;{documentTitle}&rdquo;
        และขั้นตอนการลงนามถูกหยุดลงแล้ว
        <br />
        {declinedByName} declined this document. The signing workflow has stopped.
      </Text>
      <Text style={msgStyle}>เหตุผล / Reason: {reason}</Text>
      <Button href={dashboardUrl} style={ctaStyle}>
        ดูรายละเอียดในแดชบอร์ด / View in Dashboard
      </Button>
    </BaseEmailLayout>
  );
}

export function CompletedEmail({
  senderEmail,
  documentTitle,
  downloadUrl,
  attached,
  abuseUrl,
}: {
  senderEmail: string;
  documentTitle: string;
  downloadUrl: string;
  attached: boolean;
  abuseUrl: string;
}) {
  return (
    <BaseEmailLayout
      preview={`เอกสาร "${documentTitle}" เสร็จสมบูรณ์แล้ว`}
      senderEmail={senderEmail}
      documentTitle={documentTitle}
      abuseUrl={abuseUrl}
    >
      <Text>
        เอกสาร &ldquo;{documentTitle}&rdquo; ลงนาม/อนุมัติครบทุกคนเรียบร้อยแล้ว
        พร้อมหน้าประวัติการลงนาม (Audit Trail)
        <br />
        All participants have completed &ldquo;{documentTitle}&rdquo; with an attached audit
        trail page.
      </Text>
      <Button href={downloadUrl} style={ctaStyle}>
        ดาวน์โหลดเอกสารฉบับสมบูรณ์ / Download Completed PDF
      </Button>
      {attached && (
        <Text style={{ fontSize: "12px", color: "#475569" }}>
          ไฟล์ PDF ฉบับสมบูรณ์ถูกแนบมากับอีเมลนี้ด้วยแล้ว (PDF also attached).
        </Text>
      )}
    </BaseEmailLayout>
  );
}

export function VoidedEmail({
  senderEmail,
  documentTitle,
  abuseUrl,
}: {
  senderEmail: string;
  documentTitle: string;
  abuseUrl: string;
}) {
  return (
    <BaseEmailLayout
      preview={`เอกสาร "${documentTitle}" ถูกยกเลิกโดยผู้ส่ง`}
      senderEmail={senderEmail}
      documentTitle={documentTitle}
      abuseUrl={abuseUrl}
    >
      <Text>
        ผู้ส่ง ({senderEmail}) ได้ยกเลิกคำขอลงนามเอกสาร &ldquo;{documentTitle}&rdquo;
        ลิงก์ลงนามก่อนหน้านี้ไม่สามารถใช้งานได้อีกต่อไป
        <br />
        The sender voided this request. Previous signing links are no longer valid.
      </Text>
    </BaseEmailLayout>
  );
}

export function DeletionWarningEmail({
  senderEmail,
  documentTitle,
  deleteDateLabel,
  dashboardUrl,
}: {
  senderEmail: string;
  documentTitle: string;
  deleteDateLabel: string;
  dashboardUrl: string;
}) {
  return (
    <BaseEmailLayout
      preview={`แจ้งเตือนลบไฟล์เอกสาร "${documentTitle}" ในอีก 3 วัน`}
      senderEmail={senderEmail}
      documentTitle={documentTitle}
    >
      <Text>
        ไฟล์ PDF ของเอกสาร &ldquo;{documentTitle}&rdquo; จะถูกลบอัตโนมัติในวันที่{" "}
        {deleteDateLabel} ตามนโยบายการจัดเก็บข้อมูล
        กรุณาดาวน์โหลดเก็บไว้หากยังจำเป็นต้องใช้งาน
        <br />
        Files for &ldquo;{documentTitle}&rdquo; will be automatically deleted on{" "}
        {deleteDateLabel}. Please download your copy before then.
      </Text>
      <Button href={dashboardUrl} style={ctaStyle}>
        เปิดแดชบอร์ดเพื่อดาวน์โหลด / Open Dashboard
      </Button>
    </BaseEmailLayout>
  );
}
