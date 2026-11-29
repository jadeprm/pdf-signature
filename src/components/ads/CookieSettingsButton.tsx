"use client";

import { OPEN_COOKIE_SETTINGS_EVENT } from "./PdpaCookieBanner";

export function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      data-testid="footer-cookie-settings-btn"
      onClick={() => {
        window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
      }}
      className="text-start underline decoration-current/40 underline-offset-4 hover:decoration-current cursor-pointer"
    >
      {label}
    </button>
  );
}
