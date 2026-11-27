import Script from "next/script";

/**
 * Loads Google Consent Mode v2 defaults BEFORE Google AdSense / Google CMP.
 * ONLY rendered on published (non-draft) marketing content pages — NEVER in
 * (app) routes (/editor, /s/*, /dashboard/*, /admin/*, /login) or error pages.
 */
export function ConsentAndAdSenseScripts({
  enabled,
}: {
  enabled: boolean;
}) {
  const pubId = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || "";
  if (!enabled || !pubId) return null;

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
      var pref = localStorage.getItem('pdpa_ad_consent');
      if (pref === 'refused') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.requestNonPersonalizedAds = 1;
      } else if (pref === 'accepted') {
        gtag('consent', 'update', {
          ad_storage: 'granted',
          ad_user_data: 'granted',
          ad_personalization: 'granted'
        });
      }
    } catch (e) {}
  `;

  return (
    <>
      <script
        id="consent-mode-v2-defaults"
        dangerouslySetInnerHTML={{ __html: consentInit }}
      />
      <Script
        id="google-adsense-loader"
        async
        strategy="afterInteractive"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`}
        crossOrigin="anonymous"
      />
    </>
  );
}
