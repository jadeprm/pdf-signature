import Link from "next/link";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { CookieSettingsButton } from "@/components/ads/CookieSettingsButton";
import { BrandMark } from "@/components/brand/BrandLogo";

export function SiteFooter({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);

  return (
    <footer className="mt-16 bg-ink text-envelope">
      <div aria-hidden="true" className="par-avion h-1.5" />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <BrandMark className="h-12 w-12" cancelled={false} />
            <div>
              <p className="font-display text-xl font-extrabold tracking-tight">
                {SITE_CONFIG.brandName}
              </p>
              <p className="mt-0.5 max-w-xs text-sm text-air">
                {dict.common.appTagline}
              </p>
            </div>
          </div>
          <div className="flex max-w-2xl flex-wrap gap-x-5 gap-y-2 text-sm text-air">
            <Link href={`/${locale}/pdf-tools`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.nav.pdfTools}
            </Link>
            <Link href={`/${locale}/sign-pdf`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.nav.signPdf}
            </Link>
            <Link
              href={`/${locale}/request-signatures`}
              className="underline-offset-4 hover:text-envelope hover:underline"
            >
              {dict.nav.requestSignatures}
            </Link>
            <Link
              href={`/${locale}/approve-documents`}
              className="underline-offset-4 hover:text-envelope hover:underline"
            >
              {dict.footer.approveDocs}
            </Link>
            <Link
              href={`/${locale}/add-date-name-pdf`}
              className="underline-offset-4 hover:text-envelope hover:underline"
            >
              {dict.footer.addDateName}
            </Link>
            <Link href={`/${locale}/guides`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.nav.guides}
            </Link>
            <Link href={`/${locale}/faq`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.faq}
            </Link>
            <Link href={`/${locale}/security`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.security}
            </Link>
            <Link href={`/${locale}/about`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.about}
            </Link>
            <Link href={`/${locale}/contact`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.contact}
            </Link>
            <Link href={`/${locale}/privacy`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.privacy}
            </Link>
            <Link href={`/${locale}/terms`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.terms}
            </Link>
            <Link href={`/${locale}/cookies`} className="underline-offset-4 hover:text-envelope hover:underline">
              {dict.footer.cookies}
            </Link>
            <CookieSettingsButton
              label={locale === "th" ? "ตั้งค่าคุกกี้" : "Cookie settings"}
            />
          </div>
        </div>

        <div className="mt-10 border-t border-envelope/15 pt-5 text-xs leading-relaxed text-air/80">
          {dict.footer.disclaimer}
        </div>
      </div>
    </footer>
  );
}
