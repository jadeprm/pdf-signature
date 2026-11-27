import type { Metadata } from "next";
import { SITE_CONFIG, type Locale } from "@/config/site";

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

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical,
      languages: {
        th: `${base}/th${cleanSub}`,
        en: `${base}/en${cleanSub}`,
        "x-default": `${base}/th${cleanSub}`,
      },
    },
    openGraph: {
      title: options.title,
      description: options.description,
      url: canonical,
      siteName: SITE_CONFIG.brandName,
      locale: options.locale === "th" ? "th_TH" : "en_US",
      type: "website",
    },
    ...(options.isDraft ? { robots: { index: false, follow: true } } : {}),
  };
}

export function softwareApplicationJsonLd(options: {
  name: string;
  description: string;
  url: string;
  locale: Locale;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: options.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, iOS, Android, macOS, Windows",
    inLanguage: options.locale,
    description: options.description,
    url: options.url,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "THB",
    },
  };
}

export function faqPageJsonLd(
  items: Array<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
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
