import { Resend } from "resend";
import { render } from "@react-email/render";
import type * as React from "react";
import { SITE_CONFIG } from "@/config/site";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface SentEmailRecord {
  to: string;
  subject: string;
  html: string;
  text: string;
  from: string;
  attachments?: Array<{ filename: string; size: number }>;
  sentAt: string;
}

// In-memory capture store for integration/unit tests when EMAIL_TRANSPORT=stub or no key
const capturedEmails: SentEmailRecord[] = [];

export function getCapturedEmails(): SentEmailRecord[] {
  return [...capturedEmails];
}

export function clearCapturedEmails(): void {
  capturedEmails.length = 0;
}

export function getMailFrom(): string {
  return (
    process.env.MAIL_FROM ||
    `${SITE_CONFIG.brandName} <noreply@${SITE_CONFIG.mailSubdomain}>`
  );
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendTransactionalEmail(options: {
  to: string;
  subject: string;
  react: React.ReactElement;
  attachments?: EmailAttachment[];
}): Promise<{ ok: boolean; id?: string; stubbed?: boolean; error?: string }> {
  const from = getMailFrom();
  const html = await render(options.react);
  const text = await render(options.react, { plainText: true });

  const useStub =
    process.env.EMAIL_TRANSPORT === "stub" || !process.env.RESEND_API_KEY;

  if (useStub) {
    capturedEmails.push({
      to: options.to,
      subject: options.subject,
      html,
      text,
      from,
      attachments: options.attachments?.map((a) => ({
        filename: a.filename,
        size: a.content.byteLength,
      })),
      sentAt: new Date().toISOString(),
    });
    return { ok: true, id: `stub_${Date.now()}`, stubbed: true };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from,
      to: [options.to],
      subject: options.subject,
      html,
      text,
      attachments: options.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
      })),
    });
    if (result.error) {
      return { ok: false, error: result.error.message };
    }
    return { ok: true, id: result.data?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "EMAIL_SEND_FAILED",
    };
  }
}
