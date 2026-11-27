"use client";

import * as React from "react";
import { Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import type { Locale } from "@/config/site";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ContactFormClient({ locale }: { locale: Locale }) {
  const isTh = locale === "th";
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, message, turnstileToken }),
      });
      if (!res.ok) {
        setError(
          isTh
            ? "ไม่สามารถส่งข้อความได้ กรุณาตรวจสอบข้อมูลแล้วลองใหม่"
            : "Could not send your message. Please check your input and try again."
        );
      } else {
        setSent(true);
      }
    } catch {
      setError(isTh ? "เกิดข้อผิดพลาดในการเชื่อมต่อ" : "Network error.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 text-teal-900">
        <CheckCircle2 className="h-7 w-7 text-teal-700" />
        <p className="mt-2 font-bold">
          {isTh ? "ส่งข้อความเรียบร้อยแล้ว" : "Message sent"}
        </p>
        <p className="mt-1 text-sm">
          {isTh
            ? "ขอบคุณที่ติดต่อเรา ทีมงานจะตอบกลับทางอีเมลที่คุณระบุไว้"
            : "Thank you for contacting us. We will reply to your email."}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">
          {isTh ? "ชื่อของคุณ" : "Your name"}
        </label>
        <Input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">
          {isTh ? "อีเมลติดต่อกลับ" : "Email address"}
        </label>
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={320}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">
          {isTh ? "ข้อความ" : "Message"}
        </label>
        <textarea
          required
          minLength={5}
          maxLength={2000}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>

      <TurnstileWidget onToken={setTurnstileToken} />

      {error && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      <Button type="submit" size="lg" disabled={busy}>
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        <span>{isTh ? "ส่งข้อความ" : "Send message"}</span>
      </Button>
    </form>
  );
}
