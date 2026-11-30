import type { Metadata } from "next";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getLocaleMeta, isDraftLocale } from "@/lib/i18n/locales";

export function buildLocalizedMetadata(options: {
  locale: Locale;
  subpath: string; // e.g. "/sign-pdf" or ""
  title: string;
  description: string;
  isDraft?: boolean;
}): Metadata {
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const cleanSub = options.subpath.startsWith("/")
    ? options.subpath
    : options.subpath
      ? `/${options.subpath}`
      : "";
  const canonical = `${base}/${options.locale}${cleanSub}`;

  const languages: Record<string, string> = {};
  for (const loc of SITE_CONFIG.locales) {
    languages[loc] = `${base}/${loc}${cleanSub}`;
  }
  languages["x-default"] = `${base}/${SITE_CONFIG.defaultLocale}${cleanSub}`;

  const meta = getLocaleMeta(options.locale);
  const effectiveDraft = Boolean(options.isDraft) || isDraftLocale(options.locale);

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      title: options.title,
      description: options.description,
      url: canonical,
      siteName: SITE_CONFIG.brandName,
      locale: meta.ogLocale,
      type: "website",
    },
    ...(effectiveDraft ? { robots: { index: false, follow: true } } : {}),
  };
}

export function organizationJsonLd(locale: Locale) {
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const meta = getLocaleMeta(locale);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_CONFIG.brandName,
    url: `${base}/${locale}`,
    inLanguage: meta.bcp47,
  };
}

export function webSiteJsonLd(locale: Locale) {
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const meta = getLocaleMeta(locale);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.brandName,
    url: `${base}/${locale}`,
    inLanguage: meta.bcp47,
  };
}

export function softwareApplicationJsonLd(options: {
  name: string;
  description: string;
  url: string;
  locale: Locale;
}) {
  const meta = getLocaleMeta(options.locale);
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: options.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, iOS, Android, macOS, Windows",
    inLanguage: meta.bcp47,
    description: options.description,
    url: options.url,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: meta.currency,
    },
  };
}

export function faqPageJsonLd(
  items: Array<{ question: string; answer: string }>,
  locale: Locale = SITE_CONFIG.defaultLocale
) {
  const meta = getLocaleMeta(locale);
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: meta.bcp47,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function howToJsonLd(options: {
  name: string;
  description: string;
  steps: Array<{ name: string; text: string }>;
  locale?: Locale;
}) {
  const meta = getLocaleMeta(options.locale ?? SITE_CONFIG.defaultLocale);
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: options.name,
    description: options.description,
    inLanguage: meta.bcp47,
    step: options.steps.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  };
}
