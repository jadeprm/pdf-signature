import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const LOCAL_R2_DIR = path.resolve(process.cwd(), ".local-r2");

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_BUCKET_NAME &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      (process.env.R2_ENDPOINT || process.env.R2_ACCOUNT_ID)
  );
}

function getS3Client(): { client: S3Client; bucket: string } {
  const bucket = process.env.R2_BUCKET_NAME!;
  const endpoint =
    process.env.R2_ENDPOINT ||
    `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
  return { client, bucket };
}

function localSignSecret(): string {
  return (
    process.env.BETTER_AUTH_SECRET ||
    process.env.CRON_SECRET ||
    "local-dev-r2-hmac-secret"
  );
}

export function signLocalR2Params(
  method: "GET" | "PUT",
  key: string,
  exp: number
): string {
  return crypto
    .createHmac("sha256", localSignSecret())
    .update(`${method}:${key}:${exp}`)
    .digest("hex");
}

export function verifyLocalR2Signature(
  method: "GET" | "PUT",
  key: string,
  exp: number,
  sig: string
): boolean {
  if (Date.now() > exp) return false;
  const expected = signLocalR2Params(method, key, exp);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(sig, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function safeLocalPath(key: string): string {
  const normalized = path.posix.normalize(key).replace(/^(\.\.\/)+/, "");
  const full = path.resolve(LOCAL_R2_DIR, normalized);
  if (!full.startsWith(LOCAL_R2_DIR)) {
    throw new Error("Invalid storage key");
  }
  return full;
}

export function makeObjectKey(
  prefix: "originals" | "finals" | "signatures",
  ownerOrDocId: string,
  ext: "pdf" | "png"
): string {
  const rand = crypto.randomBytes(12).toString("hex");
  const safeId = ownerOrDocId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `${prefix}/${safeId}/${Date.now().toString(36)}_${rand}.${ext}`;
}

/**
 * Issues a short-TTL presigned PUT URL so uploads go browser -> R2 directly.
 */
export async function createPresignedUploadUrl(options: {
  key: string;
  contentType: "application/pdf" | "image/png";
  maxBytes?: number;
  expiresInSeconds?: number;
  origin?: string;
}): Promise<{ url: string; key: string; expiresIn: number }> {
  const expiresIn = options.expiresInSeconds ?? 300;

  if (isR2Configured()) {
    const { client, bucket } = getS3Client();
    const cmd = new PutObjectCommand({
      Bucket: bucket,
      Key: options.key,
      ContentType: options.contentType,
    });
    const url = await getSignedUrl(client, cmd, { expiresIn });
    return { url, key: options.key, expiresIn };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Cloudflare R2 credentials are required in production");
  }

  const exp = Date.now() + expiresIn * 1000;
  const sig = signLocalR2Params("PUT", options.key, exp);
  const url = `/api/dev-r2?key=${encodeURIComponent(options.key)}&exp=${exp}&sig=${sig}`;
  return { url, key: options.key, expiresIn };
}

/**
 * Issues a short-TTL presigned GET URL strictly scoped to one authorized object key.
 */
export async function createPresignedDownloadUrl(options: {
  key: string;
  filename?: string;
  inline?: boolean;
  expiresInSeconds?: number;
  origin?: string;
}): Promise<{ url: string; expiresIn: number }> {
  const expiresIn = options.expiresInSeconds ?? 300;

  if (isR2Configured()) {
    const { client, bucket } = getS3Client();
    const disposition = options.filename
      ? `${options.inline ? "inline" : "attachment"}; filename="${options.filename.replace(/["\\\r\n]/g, "")}"`
      : undefined;
    const cmd = new GetObjectCommand({
      Bucket: bucket,
      Key: options.key,
      ResponseContentDisposition: disposition,
    });
    const url = await getSignedUrl(client, cmd, { expiresIn });
    return { url, expiresIn };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Cloudflare R2 credentials are required in production");
  }

  const exp = Date.now() + expiresIn * 1000;
  const sig = signLocalR2Params("GET", options.key, exp);
  const qs = new URLSearchParams({
    key: options.key,
    exp: String(exp),
    sig,
  });
  if (options.filename) qs.set("filename", options.filename);
  if (options.inline) qs.set("inline", "1");
  const prefix = options.origin ? options.origin : "";
  return { url: `${prefix}/api/dev-r2?${qs.toString()}`, expiresIn };
}

export async function putObjectBytes(
  key: string,
  bytes: Uint8Array,
  contentType: "application/pdf" | "image/png"
): Promise<void> {
  if (isR2Configured()) {
    const { client, bucket } = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: bytes,
        ContentType: contentType,
      })
    );
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Cloudflare R2 credentials are required in production");
  }

  const full = safeLocalPath(key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, bytes);
}

export async function getObjectBytes(key: string): Promise<Uint8Array> {
  if (isR2Configured()) {
    const { client, bucket } = getS3Client();
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key })
    );
    if (!res.Body) throw new Error("Empty object body");
    return new Uint8Array(await res.Body.transformToByteArray());
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Cloudflare R2 credentials are required in production");
  }

  const full = safeLocalPath(key);
  const buf = await fs.readFile(full);
  return new Uint8Array(buf);
}

export async function headObjectSize(key: string): Promise<number | null> {
  if (isR2Configured()) {
    const { client, bucket } = getS3Client();
    try {
      const res = await client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key })
      );
      return typeof res.ContentLength === "number" ? res.ContentLength : null;
    } catch {
      return null;
    }
  }

  try {
    const full = safeLocalPath(key);
    const stat = await fs.stat(full);
    return stat.size;
  } catch {
    return null;
  }
}

export async function deleteObjects(keys: string[]): Promise<void> {
  const unique = Array.from(new Set(keys.filter(Boolean)));
  if (unique.length === 0) return;

  if (isR2Configured()) {
    const { client, bucket } = getS3Client();
    if (unique.length === 1) {
      await client.send(
        new DeleteObjectCommand({ Bucket: bucket, Key: unique[0] })
      );
      return;
    }
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: unique.map((Key) => ({ Key })) },
      })
    );
    return;
  }

  for (const key of unique) {
    try {
      await fs.unlink(safeLocalPath(key));
    } catch {
      // ignore missing file
    }
  }
}
