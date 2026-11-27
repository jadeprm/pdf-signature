import { validateServerEnv } from "@/lib/env";

/**
 * Next.js startup hook: validates production env vars on server boot and emits
 * a clear, secret-free diagnostic listing any missing variable names.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const isProd = process.env.NODE_ENV === "production";
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

  // Validate site URL (throws in strict production build if localhost)
  const result = validateServerEnv();

  if (isProd && !isBuildPhase && !result.ok) {
    console.error(
      `[startup:env] Missing or invalid production environment variables: ${result.missing.join(", ")}. Backend routes (/api/auth, /api/documents, /api/contact) will return 503 until configured. Client-side self-sign remains available.`
    );
  }
}
