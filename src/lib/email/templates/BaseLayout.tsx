import * as React from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { SITE_CONFIG } from "@/config/site";

/**
 * Policy-safe transactional email wrapper:
 * - Zero ads.
 * - Shows sender's verified email & document title prominently.
 * - Explains how to verify the sender.
 * - Includes abuse report link and reminder unsubscribe link when applicable.
 */
export function BaseEmailLayout({
  preview,
  senderEmail,
  documentTitle,
  abuseUrl,
  unsubscribeUrl,
  children,
}: {
  preview: string;
  senderEmail?: string;
  documentTitle?: string;
  abuseUrl?: string;
  unsubscribeUrl?: string;
  children?: React.ReactNode;
}) {
  return (
    <Html lang="th">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header}>
            <Text style={styles.brand}>{SITE_CONFIG.brandName}</Text>
          </Section>

          {(senderEmail || documentTitle) && (
            <Section style={styles.senderBox}>
              {documentTitle && (
                <Text style={styles.metaLine}>
                  <strong>เอกสาร / Document:</strong> {documentTitle}
                </Text>
              )}
              {senderEmail && (
                <Text style={styles.metaLine}>
                  <strong>ผู้ส่งที่ยืนยันอีเมลแล้ว / Verified sender:</strong>{" "}
                  {senderEmail}
                </Text>
              )}
              {senderEmail && (
                <Text style={styles.verifyTip}>
                  ตรวจสอบผู้ส่ง: หากคุณไม่รู้จักอีเมล {senderEmail}{" "}
                  หรือไม่ได้คาดหวังเอกสารนี้ กรุณาอย่ากดลงนามและติดต่อผู้ส่งผ่านช่องทางอื่นเพื่อยืนยันก่อน
                  (Verify sender: if you do not recognize {senderEmail}, confirm
                  with the sender directly before signing.)
                </Text>
              )}
            </Section>
          )}

          <Section style={styles.content}>{children}</Section>

          <Hr style={styles.hr} />

          <Section style={styles.footer}>
            <Text style={styles.footerText}>
              ส่งจาก {SITE_CONFIG.brandName} ({SITE_CONFIG.mailSubdomain}) —
              ไม่มีโฆษณาในอีเมลธุรกรรม
            </Text>
            {(abuseUrl || unsubscribeUrl) && (
              <Text style={styles.footerLinks}>
                {abuseUrl && (
                  <Link href={abuseUrl} style={styles.link}>
                    รายงานการใช้งานที่น่าสงสัย / Report suspicious request
                  </Link>
                )}
                {abuseUrl && unsubscribeUrl ? " · " : ""}
                {unsubscribeUrl && (
                  <Link href={unsubscribeUrl} style={styles.link}>
                    ยกเลิกอีเมลแจ้งเตือนสำหรับเอกสารนี้ / Unsubscribe from reminders
                  </Link>
                )}
              </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: "#f8fafc",
    fontFamily: "Sarabun, -apple-system, BlinkMacSystemFont, sans-serif",
    color: "#0f172a",
    margin: 0,
    padding: "24px 12px",
  },
  container: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    maxWidth: "580px",
    margin: "0 auto",
    padding: "24px",
  },
  header: {
    marginBottom: "16px",
  },
  brand: {
    fontSize: "18px",
    fontWeight: 700,
    color: "#0f766e",
    margin: 0,
  },
  senderBox: {
    backgroundColor: "#f0fdfa",
    border: "1px solid #99f6e4",
    borderRadius: "8px",
    padding: "12px 14px",
    marginBottom: "18px",
  },
  metaLine: {
    fontSize: "13px",
    margin: "0 0 4px 0",
    color: "#134e4a",
  },
  verifyTip: {
    fontSize: "12px",
    margin: "6px 0 0 0",
    color: "#334155",
    lineHeight: "1.5",
  },
  content: {
    fontSize: "14px",
    lineHeight: "1.6",
  },
  hr: {
    borderColor: "#e2e8f0",
    margin: "22px 0 14px",
  },
  footer: {
    fontSize: "12px",
    color: "#64748b",
  },
  footerText: {
    margin: "0 0 6px 0",
    fontSize: "12px",
    color: "#64748b",
  },
  footerLinks: {
    margin: 0,
    fontSize: "12px",
  },
  link: {
    color: "#0f766e",
    textDecoration: "underline",
  },
};
