import Link from "next/link";
import { FileSignature } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function SiteHeader({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2.5 font-bold text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
            <FileSignature className="h-5 w-5" />
          </span>
          <span className="text-lg tracking-tight">{SITE_CONFIG.brandName}</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-5 text-sm font-semibold text-slate-700 md:flex"
        >
          <Link
            href={`/${locale}/sign-pdf`}
            className="hover:text-teal-700 transition-colors"
          >
            {dict.nav.signPdf}
          </Link>
          <Link
            href={`/${locale}/request-signatures`}
            className="hover:text-teal-700 transition-colors"
          >
            {dict.nav.requestSignatures}
          </Link>
          <Link
            href={`/${locale}/guides`}
            className="hover:text-teal-700 transition-colors"
          >
            {dict.nav.guides}
          </Link>
          <Link
            href={`/${locale}/security`}
            className="hover:text-teal-700 transition-colors"
          >
            {dict.nav.security}
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-teal-700 transition-colors"
          >
            {dict.nav.dashboard}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} />
          <Link
            href={`/${locale}/login`}
            className="hidden h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            {dict.nav.login}
          </Link>
          <Link
            href={`/${locale}/sign-pdf`}
            data-testid="header-sign-cta"
            className="inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 sm:min-h-9 sm:text-sm"
          >
            {dict.nav.signPdf}
          </Link>
        </div>
      </div>
    </header>
  );
}
