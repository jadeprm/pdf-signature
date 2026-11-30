"use client";

import * as React from "react";
import { Check, Copy, ExternalLink, QrCode, Share2 } from "lucide-react";
import type { Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { buildShareChannels } from "@/lib/share/channels";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ShareLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: Locale;
  title: string;
  url: string;
}

/**
 * Zero-SDK messaging share dialog (WhatsApp, LINE, WeChat on-device QR,
 * KakaoTalk plain link, Telegram, imo, Email). Loads `qrcode` lazily only
 * when the user clicks WeChat QR.
 */
export function ShareLinkDialog({
  open,
  onOpenChange,
  locale,
  title,
  url,
}: ShareLinkDialogProps) {
  const dict = getDictionary(locale);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [showQr, setShowQr] = React.useState(false);

  const channels = React.useMemo(
    () => buildShareChannels({ url, title, locale }),
    [url, title, locale]
  );

  React.useEffect(() => {
    if (!showQr || !url) return;
    let active = true;
    void import("qrcode")
      .then((QRCode) =>
        QRCode.toDataURL(url, {
          width: 220,
          margin: 2,
          color: { dark: "#14213d", light: "#ffffff" },
        })
      )
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showQr, url]);

  const handleCopy = async (id: string, textToCopy: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // ignore restricted clipboard
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={dict.common.close}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-avion" />
            <span>{dict.share.heading}</span>
          </DialogTitle>
          <DialogDescription>{dict.share.subheading}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-lg border border-air-deep bg-envelope p-2.5">
            <input
              readOnly
              value={url}
              aria-label="Share URL"
              data-testid="share-link-url-input"
              className="min-w-0 flex-1 bg-transparent text-xs font-mono text-ink focus:outline-none"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleCopy("url", url)}
              data-testid="share-copy-btn"
            >
              {copiedId === "url" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-avion" />
                  <span>{dict.common.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{dict.share.copyLink}</span>
                </>
              )}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {channels.map((ch) => {
              if (ch.mode === "link" && ch.href) {
                return (
                  <a
                    key={ch.id}
                    href={ch.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`share-channel-${ch.id}`}
                    className="inline-flex min-h-10 items-center justify-between rounded-lg border border-air-deep bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-avion hover:bg-air/35"
                  >
                    <span>{ch.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-ink-soft" />
                  </a>
                );
              }
              if (ch.mode === "qr") {
                return (
                  <button
                    key={ch.id}
                    type="button"
                    data-testid={`share-channel-${ch.id}`}
                    onClick={() => setShowQr((s) => !s)}
                    className="inline-flex min-h-10 items-center justify-between rounded-lg border border-air-deep bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-avion hover:bg-air/35 cursor-pointer"
                  >
                    <span>{ch.label}</span>
                    <QrCode className="h-3.5 w-3.5 text-avion" />
                  </button>
                );
              }
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-testid={`share-channel-${ch.id}`}
                  onClick={() =>
                    void handleCopy(ch.id, `${title}: ${url}`)
                  }
                  className="inline-flex min-h-10 items-center justify-between rounded-lg border border-air-deep bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-avion hover:bg-air/35 cursor-pointer"
                >
                  <span>
                    {copiedId === ch.id ? dict.common.copied : ch.label}
                  </span>
                  <Copy className="h-3.5 w-3.5 text-ink-soft" />
                </button>
              );
            })}
          </div>

          {showQr && (
            <div
              data-testid="share-wechat-qr"
              className="flex flex-col items-center rounded-xl border border-air-deep bg-white p-4 text-center"
            >
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="WeChat QR code"
                  className="h-44 w-44"
                />
              ) : (
                <div className="h-44 w-44 animate-pulse rounded bg-air/50" />
              )}
              <p className="mt-2 text-xs text-ink-soft">
                {dict.share.wechatScanHint}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
