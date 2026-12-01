import Link from "next/link";
import { CheckCircle2, HelpCircle, ShieldCheck } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { DraftBanner } from "@/components/content/DraftBanner";
import { AdSlot } from "@/components/ads/AdSlot";
import { ConsentAndAdSenseScripts } from "@/components/ads/ConsentAndAdSenseScripts";
import { faqPageJsonLd, softwareApplicationJsonLd } from "@/lib/seo/metadata";
import { TOOLS, type ToolDef } from "@/lib/pdf-tools/registry";
import { getToolLandingCopy, toolLandingIsDraft } from "@/lib/pdf-tools/landing-copy";
import { ToolHandoffPicker } from "./ToolHandoffPicker";

export { toolLandingIsDraft };

/** Grid of every tool plus self-sign; used on the hub and under each landing. */
export function ToolsGrid({ locale, exclude }: { locale: Locale; exclude?: string }) {
  const t = getDictionary(locale).tools;
  const cards = [
    ...TOOLS.filter((x) => x.id !== exclude).map((x) => ({
      href: `/${locale}${x.landingSubpath}`,
      name: t[x.nameKey],
      desc: t[x.descKey],
    })),
    { href: `/${locale}/sign-pdf`, name: t.signName, desc: t.signDesc },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="tools-grid">
      {cards.map((c) => (
        <li key={c.href}>
          <Link
            href={c.href}
            className="block h-full rounded-[8px] border border-air-deep bg-white p-5 transition-colors hover:border-avion"
          >
            <span className="block font-display text-lg font-bold text-ink">{c.name}</span>
            <span className="mt-1 block text-sm text-ink-soft">{c.desc}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ToolLanding({ tool, locale }: { tool: ToolDef; locale: Locale }) {
  const t = getDictionary(locale).tools;
  const copy = getToolLandingCopy(tool.id, locale);
  const isDraft = toolLandingIsDraft(locale);
  const name = t[tool.nameKey];
  const url = `${SITE_CONFIG.siteUrl}/${locale}${tool.landingSubpath}`;

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!isDraft} />
      <DraftBanner isDraft={isDraft} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            softwareApplicationJsonLd({ name: `${SITE_CONFIG.brandName} — ${name}`, description: t[tool.descKey], url, locale })
          ),
        }}
      />
      {copy && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqPageJsonLd(copy.faqs.map((f) => ({ question: f.q, answer: f.a })), locale)),
          }}
        />
      )}
      <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{name}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-ink-soft">{t[tool.descKey]}</p>
        </div>
        <div className="mt-8">
          <ToolHandoffPicker tool={tool} locale={locale} />
        </div>
        <div className="mt-6 flex items-start gap-3 rounded-[8px] border border-air-deep bg-air/40 p-4 text-sm text-ink">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-avion" aria-hidden />
          <p>{t.privacyLine}</p>
        </div>

        {copy && (
          <div className="mt-12 space-y-8">
            <section className="rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
              <ol className="space-y-2 text-sm text-ink-soft sm:text-base">
                {copy.steps.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-envelope">
                      {i + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </section>
            {copy.sections.map((s) => (
              <section key={s.heading} className="rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                  <CheckCircle2 className="h-5 w-5 text-avion" aria-hidden />
                  {s.heading}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">{s.body}</p>
              </section>
            ))}
            <section className="rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                <HelpCircle className="h-5 w-5 text-avion" aria-hidden />
                FAQ
              </h2>
              <div className="mt-4 divide-y divide-air-deep">
                {copy.faqs.map((f) => (
                  <div key={f.q} className="py-4 first:pt-0 last:pb-0">
                    <h3 className="font-bold text-ink">{f.q}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        <div className="mt-12">
          <ToolsGrid locale={locale} exclude={tool.id} />
        </div>
        <AdSlot slotEnvKey="tool" format="horizontal" isDraft={isDraft} />
      </main>
    </>
  );
}
