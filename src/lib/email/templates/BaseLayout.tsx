import * as React from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { SITE_CONFIG } from "@/config/site";

/**
 * Policy-safe transactional email wrapper (playdf "Registered mail, plainly done"):
 * - Zero ads.
 * - 6px Par Avion top edge.
 * - Hosted playdf stamp mark PNG + ink/avion/air palette.
 * - Shows sender's verified email & document title prominently.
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
  const markUrl = `${SITE_CONFIG.siteUrl.replace(/\/$/, "")}/brand/playdf-mark.png`;

  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {/* 6px Par Avion top edge (table cells for broad email-client compatibility) */}
          <table
            role="presentation"
            width="100%"
            cellPadding={0}
            cellSpacing={0}
            style={styles.parAvionTable}
          >
            <tbody>
              <tr>
                <td style={{ height: "6px", backgroundColor: "#c8102e", width: "16.66%" }} />
                <td style={{ height: "6px", backgroundColor: "#f7f9fc", width: "8.33%" }} />
                <td style={{ height: "6px", backgroundColor: "#1d3f8f", width: "16.66%" }} />
                <td style={{ height: "6px", backgroundColor: "#f7f9fc", width: "8.33%" }} />
                <td style={{ height: "6px", backgroundColor: "#c8102e", width: "16.66%" }} />
                <td style={{ height: "6px", backgroundColor: "#f7f9fc", width: "8.33%" }} />
                <td style={{ height: "6px", backgroundColor: "#1d3f8f", width: "16.66%" }} />
                <td style={{ height: "6px", backgroundColor: "#f7f9fc", width: "8.37%" }} />
              </tr>
            </tbody>
          </table>

          <Section style={styles.inner}>
            <Section style={styles.header}>
              <table role="presentation" cellPadding={0} cellSpacing={0}>
                <tbody>
                  <tr>
                    <td style={{ verticalAlign: "middle", paddingRight: "10px" }}>
                      <Img
                        src={markUrl}
                        width={28}
                        height={28}
                        alt={SITE_CONFIG.brandName}
                        style={{ display: "block" }}
                      />
                    </td>
                    <td style={{ verticalAlign: "middle" }}>
                      <Text style={styles.brand}>{SITE_CONFIG.brandName}</Text>
                    </td>
                  </tr>
                </tbody>
              </table>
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
                ไม่มีโฆษณาในอีเมลธุรกรรม / No ads in transactional emails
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
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: "#dde7f3",
    fontFamily: "Anuphan, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    color: "#14213d",
    margin: 0,
    padding: "24px 12px",
  },
  container: {
    backgroundColor: "#ffffff",
    border: "1px solid #c6d6ea",
    borderRadius: "8px",
    maxWidth: "580px",
    margin: "0 auto",
    overflow: "hidden" as const,
  },
  parAvionTable: {
    borderCollapse: "collapse" as const,
    width: "100%",
  },
  inner: {
    padding: "24px",
  },
  header: {
    marginBottom: "16px",
  },
  brand: {
    fontSize: "20px",
    fontWeight: 700,
    color: "#14213d",
    margin: 0,
    letterSpacing: "-0.02em",
  },
  senderBox: {
    backgroundColor: "#f7f9fc",
    border: "1px solid #c6d6ea",
    borderLeft: "3px solid #1d3f8f",
    borderRadius: "6px",
    padding: "12px 14px",
    marginBottom: "18px",
  },
  metaLine: {
    fontSize: "13px",
    margin: "0 0 4px 0",
    color: "#14213d",
  },
  verifyTip: {
    fontSize: "12px",
    margin: "6px 0 0 0",
    color: "#3a4a68",
    lineHeight: "1.55",
  },
  content: {
    fontSize: "14px",
    lineHeight: "1.65",
    color: "#14213d",
  },
  hr: {
    borderColor: "#c6d6ea",
    margin: "22px 0 14px",
  },
  footer: {
    fontSize: "12px",
    color: "#3a4a68",
  },
  footerText: {
    margin: "0 0 6px 0",
    fontSize: "12px",
    color: "#3a4a68",
  },
  footerLinks: {
    margin: 0,
    fontSize: "12px",
  },
  link: {
    color: "#1d3f8f",
    textDecoration: "underline",
  },
};
