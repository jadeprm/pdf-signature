import Link from "next/link";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { BrandMark, BrandWordmark } from "@/components/brand/BrandLogo";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function SiteHeader({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const navLink =
    "rounded-md px-2 py-1.5 transition-colors hover:bg-air/60 hover:text-avion";

  return (
    <header className="sticky top-0 z-30 border-b border-air-deep bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2"
          aria-label={`${SITE_CONFIG.brandName} home`}
        >
          <BrandMark className="h-9 w-9" />
          <BrandWordmark
            className="h-[22px] w-auto translate-y-[3px]"
            title={SITE_CONFIG.brandName}
          />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 text-sm font-semibold text-ink-soft md:flex"
        >
          <Link href={`/${locale}/pdf-tools`} className={navLink}>
            {dict.nav.pdfTools}
          </Link>
          <Link href={`/${locale}/sign-pdf`} className={navLink}>
            {dict.nav.signPdf}
          </Link>
          <Link href={`/${locale}/request-signatures`} className={navLink}>
            {dict.nav.requestSignatures}
          </Link>
          <Link href={`/${locale}/guides`} className={navLink}>
            {dict.nav.guides}
          </Link>
          <Link href={`/${locale}/security`} className={navLink}>
            {dict.nav.security}
          </Link>
          <Link href="/dashboard" className={navLink}>
            {dict.nav.dashboard}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} />
          <Link
            href={`/${locale}/login`}
            className="hidden h-9 items-center rounded-md border border-air-deep bg-envelope px-3 text-xs font-semibold text-ink hover:border-avion sm:inline-flex"
          >
            {dict.nav.login}
          </Link>
          <Link
            href={`/${locale}/sign-pdf`}
            data-testid="header-sign-cta"
            className="inline-flex min-h-11 items-center rounded-md bg-ink px-3.5 text-xs font-semibold text-envelope transition-colors hover:bg-avion sm:min-h-9 sm:text-sm"
          >
            {dict.nav.signPdf}
          </Link>
        </div>
      </div>
    </header>
  );
}
