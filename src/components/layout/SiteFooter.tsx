import Link from "next/link";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";

export function SiteFooter({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-base font-bold text-slate-900">
              {SITE_CONFIG.brandName}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {dict.common.appTagline}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            <Link href={`/${locale}/sign-pdf`} className="hover:text-teal-700">
              {dict.nav.signPdf}
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          {dict.footer.disclaimer}
        </div>
      </div>
    </footer>
  );
}
