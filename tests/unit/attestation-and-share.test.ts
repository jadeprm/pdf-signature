import { describe, expect, it } from "vitest";
import { buildAttestationLines } from "@/lib/pdf/attestation";
import {
  buildShareChannels,
  getRecommendedChannelOrder,
} from "@/lib/share/channels";

describe("Phase 6: South Asian attestation presets & zero-SDK share channels", () => {
  const fixedDate = new Date("2026-04-14T06:00:00Z");

  it("builds India self-attestation lines with DD/MM/YYYY date and place", () => {
    const lines = buildAttestationLines({
      preset: "india",
      name: "Priya Sharma",
      place: "Bengaluru",
      now: fixedDate,
    });
    expect(lines[0]).toBe("Self-attested");
    expect(lines).toContain("Name: Priya Sharma");
    expect(lines).toContain("Date: 14/04/2026");
    expect(lines).toContain("Place: Bengaluru");
  });

  it("builds Pakistan bilingual EN/UR CNIC attestation lines with optional approximate Hijri", () => {
    const lines = buildAttestationLines({
      preset: "pakistan",
      name: "محمد عبداللہ",
      designation: "Assistant Director",
      includeSecondaryCalendar: true,
      now: fixedDate,
    });
    expect(lines[0]).toContain("تصدیق شدہ");
    expect(lines.some((l) => l.includes("Name / نام"))).toBe(true);
    expect(lines.some((l) => l.includes("Designation / عہدہ"))).toBe(true);
    expect(lines.some((l) => l.includes("14-04-2026"))).toBe(true);
    expect(lines.some((l) => l.includes("Hijri (approx.)"))).toBe(true);
  });

  it("builds Bangladesh সত্যায়িত NID attestation lines with Bangla calendar & Bengali digits", () => {
    const lines = buildAttestationLines({
      preset: "bangladesh",
      name: "রহিম উদ্দিন",
      designation: "উপ-পরিচালক",
      includeSecondaryCalendar: true,
      now: fixedDate,
    });
    expect(lines[0]).toBe("সত্যায়িত");
    expect(lines.some((l) => l.includes("তারিখ:") && /[০-৯]/.test(l))).toBe(true);
    expect(lines.some((l) => l.includes("বঙ্গাব্দ:") && l.includes("বৈশাখ"))).toBe(true);
  });

  it("prioritizes per-market messaging share channels with zero third-party SDKs", () => {
    expect(getRecommendedChannelOrder("hi")[0]).toBe("whatsapp");
    expect(getRecommendedChannelOrder("ur")[0]).toBe("whatsapp");
    expect(getRecommendedChannelOrder("bn")).toEqual(
      expect.arrayContaining(["whatsapp", "telegram", "imo"])
    );
    expect(getRecommendedChannelOrder("ja")[0]).toBe("line");
    expect(getRecommendedChannelOrder("th")[0]).toBe("line");
    expect(getRecommendedChannelOrder("zh-Hant")[0]).toBe("line");
    expect(getRecommendedChannelOrder("zh-Hans")[0]).toBe("wechat");
    expect(getRecommendedChannelOrder("ko")[0]).toBe("kakaotalk");

    const cnChannels = buildShareChannels({
      url: "https://playdf.app/s/demo",
      title: "报价单",
      locale: "zh-Hans",
    });
    expect(cnChannels[0].id).toBe("wechat");
    expect(cnChannels[0].mode).toBe("qr");

    const inChannels = buildShareChannels({
      url: "https://playdf.app/s/demo",
      title: "NOC",
      locale: "hi",
    });
    expect(inChannels[0].href).toContain("https://wa.me/?text=");
  });
});
