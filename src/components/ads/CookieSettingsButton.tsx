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
      className="text-start hover:text-teal-700 underline decoration-slate-300 underline-offset-2 cursor-pointer"
    >
      {label}
    </button>
  );
}
