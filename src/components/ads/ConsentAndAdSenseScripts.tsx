import { headers } from "next/headers";
import Script from "next/script";
import {
  CONSENT_STORAGE_KEY,
  LEGACY_CONSENT_KEYS,
} from "@/lib/consent/storage";

/**
 * Loads Google Consent Mode v2 defaults BEFORE Google Funding Choices CMP
 * (EEA/UK/CH) and Google AdSense.
 * - Sets all ad/analytics consent defaults to 'denied' before any tag runs.
 * - Migrates legacy `sealdee_consent_v2` / `pdpa_ad_consent` -> `playdf_consent_v2` once.
 * - Automatically honors Global Privacy Control (navigator.globalPrivacyControl / Sec-GPC: 1).
 * - Uses per-request CSP nonce (zero 'unsafe-inline' in production).
 * - ONLY rendered on published (non-draft) marketing content pages — NEVER in
 *   (app) routes (/editor, /s/*, /dashboard/*, /admin/*, /login) or error pages.
 */
export async function ConsentAndAdSenseScripts({
  enabled,
}: {
  enabled: boolean;
}) {
  const pubId = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || "";
  if (!enabled || !pubId) return null;

  let nonce: string | undefined;
  let serverGpc = false;
  try {
    const hdrs = await headers();
    nonce = hdrs.get("x-nonce") ?? undefined;
    serverGpc = hdrs.get("sec-gpc") === "1";
  } catch {
    // static/test fallback
  }

  const normalizedPub = pubId.replace(/^ca-/, "");
  const legacyListJson = JSON.stringify(LEGACY_CONSENT_KEYS);

  const consentInit = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 500
    });
    try {
      var gpc = ${serverGpc ? "true" : "false"} || navigator.globalPrivacyControl === true;
      var curKey = ${JSON.stringify(CONSENT_STORAGE_KEY)};
      var legacyKeys = ${legacyListJson};
      var raw = localStorage.getItem(curKey);
      if (!raw) {
        for (var i = 0; i < legacyKeys.length; i++) {
          var oldVal = localStorage.getItem(legacyKeys[i]);
          if (oldVal) {
            raw = oldVal;
            localStorage.setItem(curKey, oldVal);
            break;
          }
        }
      }
      if (raw) {
        for (var j = 0; j < legacyKeys.length; j++) {
          if (localStorage.getItem(legacyKeys[j]) !== null) {
            localStorage.removeItem(legacyKeys[j]);
          }
        }
      }
      var personalized = false;
      var adStorage = 'denied';
      if (raw) {
        if (raw === 'accepted') {
          personalized = !gpc;
          adStorage = 'granted';
        } else if (raw === 'refused' || raw === 'necessary') {
          personalized = false;
          adStorage = 'denied';
        } else {
          var parsed = JSON.parse(raw);
          personalized = Boolean(parsed && parsed.personalizedAds) && !gpc;
          adStorage = parsed && parsed.mode === 'all' ? 'granted' : (personalized ? 'granted' : 'denied');
        }
      }
      if (gpc || !personalized) {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.requestNonPersonalizedAds = 1;
      }
      if (raw) {
        gtag('consent', 'update', {
          ad_storage: adStorage,
          ad_user_data: personalized ? 'granted' : 'denied',
          ad_personalization: personalized ? 'granted' : 'denied'
        });
      }
    } catch (e) {}
  `;

  return (
    <>
      <script
        id="consent-mode-v2-defaults"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: consentInit }}
      />
      {/* Google certified CMP (Funding Choices / AdSense Privacy & Messaging for EEA/UK/CH) */}
      <Script
        id="google-cmp-funding-choices"
        nonce={nonce}
        async
        strategy="afterInteractive"
        src={`https://fundingchoicesmessages.google.com/i/${encodeURIComponent(normalizedPub)}?ers=1`}
      />
      <Script
        id="google-adsense-loader"
        nonce={nonce}
        async
        strategy="afterInteractive"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`}
        crossOrigin="anonymous"
      />
    </>
  );
}
