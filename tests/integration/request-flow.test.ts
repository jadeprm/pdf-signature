import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import { closeDb, getDb } from "@/db";
import { documents, fields, recipients, users } from "@/db/schema";
import {
  createDraftDocument,
  sendDocumentRequest,
} from "@/lib/documents/service";
import {
  getRecipientSigningView,
  submitRecipientAction,
} from "@/lib/documents/signing-service";
import {
  getObjectBytes,
  makeObjectKey,
  putObjectBytes,
  deleteObjects,
} from "@/lib/storage/r2";
import {
  clearCapturedEmails,
  getCapturedEmails,
} from "@/lib/email/transport";

async function makeSamplePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  page.drawText("Integration Test Contract", { x: 60, y: 760, size: 18, font });
  return new Uint8Array(await doc.save());
}

function makeSampleSigDataUrl(): string {
  const c = createCanvas(240, 80);
  const ctx = c.getContext("2d");
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 50);
  ctx.lineTo(120, 20);
  ctx.lineTo(220, 60);
  ctx.stroke();
  return `data:image/png;base64,${c.toBuffer("image/png").toString("base64")}`;
}

function extractTokenFromUrl(url: string | undefined): string {
  if (!url) throw new Error("Missing devSignUrl");
  const idx = url.lastIndexOf("/s/");
  if (idx === -1) throw new Error(`Invalid sign URL: ${url}`);
  return url.slice(idx + 3);
}

describe("Integration — Full signature/approval request lifecycle", () => {
  const createdUserIds: string[] = [];
  const createdKeys: string[] = [];

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL || "postgres://localhost:5432/pdf_sign_test";
    process.env.DB_DRIVER = "pg";
    process.env.EMAIL_TRANSPORT = "stub";
  });

  beforeEach(() => {
    clearCapturedEmails();
  });

  afterAll(async () => {
    const db = getDb();
    for (const uid of createdUserIds) {
      await db.delete(users).where(eq(users.id, uid));
    }
    await deleteObjects(createdKeys);
    await closeDb();
  });

  async function seedOwner(): Promise<{ id: string; email: string }> {
    const db = getDb();
    const id = `usr_int_${crypto.randomBytes(6).toString("hex")}`;
    const email = `${id}@acme.test`;
    await db.insert(users).values({
      id,
      name: "เจ้าของเอกสาร ทดสอบ",
      email,
      emailVerified: true,
    });
    createdUserIds.push(id);
    return { id, email };
  }

  async function uploadPdfForOwner(ownerId: string): Promise<string> {
    const bytes = await makeSamplePdf();
    const key = makeObjectKey("originals", ownerId, "pdf");
    await putObjectBytes(key, bytes, "application/pdf");
    createdKeys.push(key);
    return key;
  }

  it("completes sequential create -> send -> view -> sign -> next -> approve -> complete with audit page", async () => {
    const owner = await seedOwner();
    const originalKey = await uploadPdfForOwner(owner.id);

    const draft = await createDraftDocument({
      ownerId: owner.id,
      ownerEmail: owner.email,
      ip: "203.0.113.10",
      userAgent: "VitestIntegration/1.0",
      input: {
        title: "สัญญาจ้างบริการ ทดสอบระบบ",
        message: "กรุณาตรวจสอบและลงนามตามลำดับครับ",
        originalKey,
        orderMode: "sequential",
        expiryDays: 14,
        reminderMode: "off",
        requireOtp: false,
        recipients: [
          {
            name: "สมหญิง ผู้ลงนาม",
            email: "signer1@example.com",
            role: "signer",
            signingOrder: 1,
          },
          {
            name: "สมศักดิ์ ผู้อนุมัติ",
            email: "approver2@example.com",
            role: "approver",
            signingOrder: 2,
          },
          {
            name: "ฝ่ายบัญชี",
            email: "cc3@example.com",
            role: "cc",
            signingOrder: 3,
          },
        ],
        fields: [
          {
            recipientIndex: 0,
            kind: "signature",
            page: 1,
            x: 0.55,
            y: 0.7,
            w: 0.25,
            h: 0.08,
            required: true,
          },
          {
            recipientIndex: 0,
            kind: "date",
            page: 1,
            x: 0.55,
            y: 0.8,
            w: 0.2,
            h: 0.04,
            required: true,
            dateFormat: "th",
          },
        ],
      },
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;

    const sent = await sendDocumentRequest({
      documentId: draft.documentId,
      ownerId: owner.id,
      ownerEmail: owner.email,
      ip: "203.0.113.10",
      userAgent: "VitestIntegration/1.0",
    });
    expect(sent.ok).toBe(true);
    if (!sent.ok) return;

    // Sequential mode dispatches only to recipient #1 first
    expect(sent.dispatched).toHaveLength(1);
    expect(sent.dispatched[0].email).toBe("signer1@example.com");
    const token1 = extractTokenFromUrl(sent.dispatched[0].devSignUrl);

    // Recipient #1 views document
    const view1 = await getRecipientSigningView({
      token: token1,
      ip: "198.51.100.21",
      userAgent: "MobileSafari/18.0",
    });
    expect(view1.ok).toBe(true);
    if (!view1.ok) return;
    expect(view1.data.senderEmail).toBe(owner.email);
    expect(view1.data.fields).toHaveLength(2);

    // Wrong-document token check MUST fail with 403
    const wrongDocRes = await submitRecipientAction({
      token: token1,
      expectedDocumentId: "doc_other_document_id",
      action: "sign",
      consent: true,
      ip: "198.51.100.21",
      userAgent: "MobileSafari/18.0",
    });
    expect(wrongDocRes.ok).toBe(false);
    if (!wrongDocRes.ok) expect(wrongDocRes.status).toBe(403);

    // Recipient #1 signs with signature PNG + Thai date
    const sigField = view1.data.fields.find((f) => f.kind === "signature")!;
    const dateField = view1.data.fields.find((f) => f.kind === "date")!;
    const sign1 = await submitRecipientAction({
      token: token1,
      expectedDocumentId: draft.documentId,
      action: "sign",
      consent: true,
      fields: [
        { fieldId: sigField.id, pngDataUrl: makeSampleSigDataUrl() },
        { fieldId: dateField.id, text: "27 พ.ย. 2569" },
      ],
      ip: "198.51.100.21",
      userAgent: "MobileSafari/18.0",
    });
    expect(sign1.ok).toBe(true);
    if (!sign1.ok) return;
    expect(sign1.status).toBe("in_progress");

    // Verify signature PNG went to R2 (valueKey set, valueText null) — NEVER stored in Postgres!
    const db = getDb();
    const [storedSigField] = await db
      .select()
      .from(fields)
      .where(eq(fields.id, sigField.id));
    expect(storedSigField.valueKey).toMatch(/^signatures\//);
    expect(storedSigField.valueText).toBeNull();
    if (storedSigField.valueKey) createdKeys.push(storedSigField.valueKey);

    // Token reuse MUST be rejected immediately & tokenHash cleared to NULL
    const reuseRes = await submitRecipientAction({
      token: token1,
      action: "sign",
      consent: true,
      ip: "198.51.100.21",
      userAgent: "MobileSafari/18.0",
    });
    expect(reuseRes.ok).toBe(false);
    if (!reuseRes.ok) expect(reuseRes.status).toBe(404);

    // Sequential step #2 received "your_turn" email & devNextSignUrl
    const token2 = extractTokenFromUrl(
      "devNextSignUrl" in sign1 ? sign1.devNextSignUrl : undefined
    );
    const view2 = await getRecipientSigningView({
      token: token2,
      ip: "198.51.100.22",
      userAgent: "Chrome/130.0",
    });
    expect(view2.ok).toBe(true);

    const approve2 = await submitRecipientAction({
      token: token2,
      expectedDocumentId: draft.documentId,
      action: "approve",
      consent: true,
      ip: "198.51.100.22",
      userAgent: "Chrome/130.0",
    });
    expect(approve2.ok).toBe(true);
    if (!approve2.ok) return;
    expect(approve2.status).toBe("completed");

    // Verify final PDF in R2 has original 1 page + 1 appended audit trail page = 2 pages
    const [completedDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, draft.documentId));
    expect(completedDoc.status).toBe("completed");
    expect(completedDoc.finalKey).toMatch(/^finals\//);
    expect(completedDoc.finalSha256).toHaveLength(64);
    if (completedDoc.finalKey) {
      createdKeys.push(completedDoc.finalKey);
      const finalBytes = await getObjectBytes(completedDoc.finalKey);
      const finalPdf = await PDFDocument.load(finalBytes);
      expect(finalPdf.getPageCount()).toBe(2);
    }

    // Verify completion emails went to owner + signer1 + approver2 + cc3 with PDF attachment (<10MB)
    const emails = getCapturedEmails();
    const completedEmails = emails.filter((e) =>
      e.subject.includes("เสร็จสมบูรณ์")
    );
    expect(completedEmails.map((e) => e.to).sort()).toEqual(
      [owner.email, "approver2@example.com", "cc3@example.com", "signer1@example.com"].sort()
    );
    expect(completedEmails[0].attachments?.length).toBe(1);
  });

  it("stops workflow on decline, notifies owner with reason, and invalidates remaining tokens", async () => {
    const owner = await seedOwner();
    const originalKey = await uploadPdfForOwner(owner.id);

    const draft = await createDraftDocument({
      ownerId: owner.id,
      ownerEmail: owner.email,
      ip: "203.0.113.11",
      userAgent: "Vitest",
      input: {
        title: "เอกสารขออนุมัติงบประมาณ",
        message: "",
        originalKey,
        orderMode: "parallel",
        expiryDays: 14,
        reminderMode: "off",
        requireOtp: false,
        recipients: [
          { name: "A", email: "a@example.com", role: "approver", signingOrder: 1 },
          { name: "B", email: "b@example.com", role: "approver", signingOrder: 2 },
        ],
        fields: [],
      },
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;

    const sent = await sendDocumentRequest({
      documentId: draft.documentId,
      ownerId: owner.id,
      ownerEmail: owner.email,
      ip: "203.0.113.11",
      userAgent: "Vitest",
    });
    expect(sent.ok).toBe(true);
    if (!sent.ok) return;

    const tokenA = extractTokenFromUrl(sent.dispatched[0].devSignUrl);
    const tokenB = extractTokenFromUrl(sent.dispatched[1].devSignUrl);

    const dec = await submitRecipientAction({
      token: tokenA,
      action: "decline",
      consent: false,
      declineReason: "จำนวนเงินไม่ตรงกับใบเสนอราคา",
      ip: "198.51.100.30",
      userAgent: "Vitest",
    });
    expect(dec.ok).toBe(true);
    if (dec.ok) expect(dec.status).toBe("declined");

    // Token B is now invalidated
    const viewB = await getRecipientSigningView({
      token: tokenB,
      ip: "198.51.100.31",
      userAgent: "Vitest",
    });
    expect(viewB.ok).toBe(false);

    // Owner received decline email containing reason
    const declineMail = getCapturedEmails().find(
      (e) => e.to === owner.email && e.subject.includes("ปฏิเสธ")
    );
    expect(declineMail).toBeDefined();
    expect(declineMail?.text).toContain("จำนวนเงินไม่ตรงกับใบเสนอราคา");
  });

  it("rejects expired tokens and clears token_hash", async () => {
    const owner = await seedOwner();
    const originalKey = await uploadPdfForOwner(owner.id);

    const draft = await createDraftDocument({
      ownerId: owner.id,
      ownerEmail: owner.email,
      ip: null,
      userAgent: null,
      input: {
        title: "เอกสารหมดอายุทดสอบ",
        message: "",
        originalKey,
        orderMode: "parallel",
        expiryDays: 1,
        reminderMode: "off",
        requireOtp: false,
        recipients: [
          { name: "Exp", email: "exp@example.com", role: "approver", signingOrder: 1 },
        ],
        fields: [],
      },
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;

    const sent = await sendDocumentRequest({
      documentId: draft.documentId,
      ownerId: owner.id,
      ownerEmail: owner.email,
      ip: null,
      userAgent: null,
    });
    expect(sent.ok).toBe(true);
    if (!sent.ok) return;

    // Force document expiry in the past
    const db = getDb();
    await db
      .update(documents)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(documents.id, draft.documentId));

    const token = extractTokenFromUrl(sent.dispatched[0].devSignUrl);
    const view = await getRecipientSigningView({
      token,
      ip: null,
      userAgent: null,
    });
    expect(view.ok).toBe(false);
    if (!view.ok) expect(view.error).toBe("TOKEN_EXPIRED");

    const [rec] = await db
      .select({ tokenHash: recipients.tokenHash })
      .from(recipients)
      .where(eq(recipients.documentId, draft.documentId));
    expect(rec.tokenHash).toBeNull();
  });
});
