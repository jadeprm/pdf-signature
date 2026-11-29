"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { type Locale } from "@/config/site";
import { sanitizeSameOriginNext } from "@/lib/env";
import { authClient } from "@/lib/auth/client";
import { BrandLockup } from "@/components/brand/BrandLogo";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginClient({ locale }: { locale: Locale }) {
  const isTh = locale === "th";
  const searchParams = useSearchParams();
  const nextPath = sanitizeSameOriginNext(searchParams.get("next"), "/dashboard");

  const [email, setEmail] = React.useState("");
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [busyGoogle, setBusyGoogle] = React.useState(false);
  const [busyMagic, setBusyMagic] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const busy = busyGoogle || busyMagic;

  const isProd = process.env.NODE_ENV === "production";
  const hasTurnstileKey = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setError(
        isTh ? "กรุณากรอกอีเมลที่ถูกต้อง" : "Please enter a valid email address."
      );
      return;
    }

    if (isProd && !hasTurnstileKey) {
      setError(
        isTh
          ? "ระบบป้องกันบอทยังไม่พร้อมใช้งานชั่วคราว กรุณาลองใหม่ภายหลัง"
          : "Bot protection is temporarily unavailable. Please try again later."
      );
      return;
    }

    if (!turnstileToken && (hasTurnstileKey || isProd)) {
      setError(
        isTh
          ? "กรุณายืนยันว่าคุณไม่ใช่บอทก่อนดำเนินการ"
          : "Please complete the anti-bot verification."
      );
      return;
    }

    setBusyMagic(true);
    try {
      const res = await authClient.signIn.magicLink({
        email: trimmed,
        callbackURL: nextPath,
        fetchOptions: {
          headers: {
            "x-turnstile-token": turnstileToken,
          },
        },
      });
      if (res.error) {
        setError(
          res.error.status === 503
            ? isTh
              ? "ระบบเข้าสู่ระบบไม่พร้อมใช้งานชั่วคราว กรุณาลองใหม่ภายหลัง"
              : "Service temporarily unavailable. Please try again later."
            : res.error.message ||
                (isTh
                  ? "ไม่สามารถส่งลิงก์ได้ กรุณาลองใหม่"
                  : "Could not send link.")
        );
      } else {
        setSent(true);
      }
    } catch {
      setError(
        isTh
          ? "ระบบไม่พร้อมใช้งานชั่วคราว กรุณาลองใหม่อีกครั้ง"
          : "Service temporarily unavailable. Please try again."
      );
    } finally {
      setBusyMagic(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusyGoogle(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: nextPath,
      });
      if (res?.error) {
        const status = res.error.status;
        if (status === 503) {
          setError(
            isTh
              ? "ระบบเข้าสู่ระบบยังไม่พร้อมใช้งาน (ยังไม่ได้ตั้งค่าฐานข้อมูลหรือคีย์ Auth บนเซิร์ฟเวอร์)"
              : "Sign-in service is temporarily unavailable (database or auth secret not configured on server)."
          );
        } else {
          setError(
            res.error.message ||
              (isTh
                ? "ยังไม่ได้ตั้งค่า Google Sign-In บนเซิร์ฟเวอร์นี้ (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)"
                : "Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).")
          );
        }
        setBusyGoogle(false);
        return;
      }
      if (!res?.data?.url) {
        setBusyGoogle(false);
      }
    } catch {
      setError(
        isTh
          ? "ยังไม่ได้ตั้งค่า Google Sign-In บนเซิร์ฟเวอร์นี้"
          : "Google Sign-In is not configured on this server."
      );
      setBusyGoogle(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-white px-4 py-10">
      <Link
        href={`/${locale}`}
        className="mb-6 inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-avion"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        <span>{isTh ? "กลับหน้าแรก" : "Back to home"}</span>
      </Link>

      <div className="rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
        <div className="mb-5">
          <BrandLockup />
        </div>

        <h1 className="text-2xl font-bold text-ink">
          {isTh ? "เข้าสู่ระบบเพื่อส่งขอลายเซ็น" : "Sign in to request signatures"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          {isTh
            ? "ผู้รับเอกสารไม่ต้องสมัครสมาชิก • การเซ็น PDF ด้วยตัวเองไม่ต้องเข้าสู่ระบบ"
            : "Recipients never need an account • Self-signing PDFs requires no login."}
        </p>

        {sent ? (
          <div
            role="status"
            className="mt-6 rounded-[8px] border border-air-deep bg-air/40 p-4 text-sm text-ink"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-avion" />
              <div>
                <p className="font-bold">
                  {isTh ? "ส่งลิงก์เข้าสู่ระบบแล้ว" : "Magic link sent"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  {isTh
                    ? `กรุณาตรวจสอบกล่องจดหมายของ ${email} แล้วคลิกลิงก์เพื่อเข้าสู่ระบบ (ลิงก์หมดอายุใน 10 นาที)`
                    : `Check your inbox at ${email} and click the sign-in link (expires in 10 minutes).`}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="min-h-11 w-full"
              disabled={busy}
              onClick={() => void handleGoogle()}
              data-testid="google-signin-btn"
            >
              {busyGoogle && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isTh ? "ดำเนินการต่อด้วย Google" : "Continue with Google"}
              </span>
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-air-deep" />
              <span className="mx-3 shrink text-xs font-medium text-ink-soft">
                {isTh ? "หรือใช้อีเมล Magic Link" : "or email magic link"}
              </span>
              <div className="flex-grow border-t border-air-deep" />
            </div>

            <form onSubmit={(e) => void handleMagicLink(e)} className="space-y-3">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 block text-xs font-semibold text-ink"
                >
                  {isTh ? "อีเมลของคุณ" : "Your email"}
                </label>
                <Input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  data-testid="login-email-input"
                />
              </div>

              <TurnstileWidget onToken={setTurnstileToken} />

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[6px] border border-stamp/30 bg-white p-3 text-xs text-stamp-deep"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="min-h-11 w-full"
                disabled={busy || (isProd && !hasTurnstileKey)}
                data-testid="send-magic-link-btn"
              >
                {busyMagic ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                <span>
                  {isTh ? "ส่งลิงก์เข้าสู่ระบบทางอีเมล" : "Send sign-in link"}
                </span>
              </Button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
