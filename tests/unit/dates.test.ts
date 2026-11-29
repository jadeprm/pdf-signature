import { describe, expect, it } from "vitest";
import {
  DATE_FORMAT_META,
  formatBanglaDate,
  formatChineseLunarDate,
  formatCjkYmdDate,
  formatDmyDashDate,
  formatDmySlashDate,
  formatFieldDate,
  formatHijriDate,
  formatIndianSakaDate,
  formatIsoDate,
  formatJapaneseEraDate,
  formatKoreanDangiDate,
  formatKoreanDotDate,
  formatRocDate,
  formatThaiDate,
  gregorianToBanglaRevised,
  toNativeDigits,
} from "@/lib/pdf/dates";

describe("Calendars, regional display formats & native numeral systems", () => {
  const sampleDate = "2026-11-29T05:00:00Z";

  it("formats Thai Buddhist Era and ISO dates accurately", () => {
    expect(formatThaiDate(sampleDate)).toBe("29 พ.ย. 2569");
    expect(formatIsoDate(sampleDate)).toBe("2026-11-29");
    expect(formatFieldDate("th", sampleDate)).toBe("29 พ.ย. 2569");
    expect(formatFieldDate("iso", sampleDate)).toBe("2026-11-29");
  });

  it("formats native digits for Devanagari, Bengali, and Eastern Arabic-Indic", () => {
    expect(toNativeDigits("29/11/2026", "latin")).toBe("29/11/2026");
    expect(toNativeDigits("29/11/2026", "deva")).toBe("२९/११/२०२६");
    expect(toNativeDigits("29-11-2026", "beng")).toBe("২৯-১১-২০২৬");
    expect(toNativeDigits("29-11-2026", "arabext")).toBe("۲۹-۱۱-۲۰۲۶");
  });

  it("formats regional default display styles (IN, PK/BD, CN, TW, JP, KR)", () => {
    expect(formatDmySlashDate(sampleDate)).toBe("29/11/2026");
    expect(formatDmySlashDate(sampleDate, "deva")).toBe("२९/११/२०२६");
    expect(formatDmyDashDate(sampleDate)).toBe("29-11-2026");
    expect(formatDmyDashDate(sampleDate, "beng")).toBe("২৯-১১-২০২৬");
    expect(formatDmyDashDate(sampleDate, "arabext")).toBe("۲۹-۱۱-۲۰۲۶");
    expect(formatCjkYmdDate(sampleDate)).toBe("2026年11月29日");
    expect(formatRocDate(sampleDate)).toBe("民國115年11月29日");
    expect(formatJapaneseEraDate(sampleDate)).toContain("令和");
    expect(formatKoreanDotDate(sampleDate)).toBe("2026. 11. 29.");
  });

  it("formats Indian Saka, Hijri (marked approximate), Chinese lunar, and Korean Dangi calendars", () => {
    const saka = formatIndianSakaDate(sampleDate, "deva");
    expect(saka.length).toBeGreaterThan(4);
    expect(saka).toMatch(/[०-९]/);

    const hijriUmalqura = formatHijriDate(sampleDate, "islamic-umalqura", "arabext", "ur-PK");
    const hijriCivil = formatHijriDate(sampleDate, "islamic-civil", "latin", "en-GB");
    expect(hijriUmalqura.length).toBeGreaterThan(4);
    expect(hijriCivil.length).toBeGreaterThan(4);
    expect(DATE_FORMAT_META.hijri_umalqura.approximate).toBe(true);
    expect(DATE_FORMAT_META.hijri_civil.approximate).toBe(true);
    expect(DATE_FORMAT_META.hijri_umalqura.approximateNote).toMatch(/moon-sighting/i);

    const cnLunar = formatChineseLunarDate(sampleDate);
    expect(cnLunar.length).toBeGreaterThan(3);

    const dangi = formatKoreanDangiDate(sampleDate);
    expect(dangi).toContain("단기");
    expect(dangi).toContain("4359");
  });

  it("converts Bangla revised calendar (Bangabda) accurately across Pohela Boishakh and leap-year Falgun", () => {
    // 14 April 2026 = 1 Boishakh 1433
    expect(gregorianToBanglaRevised(2026, 4, 14)).toMatchObject({
      year: 1433,
      month: 1,
      day: 1,
      monthNameBn: "বৈশাখ",
    });
    // 13 April 2026 = 30 Chaitra 1432 (last day of previous Bangla year)
    expect(gregorianToBanglaRevised(2026, 4, 13)).toMatchObject({
      year: 1432,
      month: 12,
      day: 30,
      monthNameBn: "চৈত্র",
    });
    // 15 Oct 2026 = 30 Ashwin 1433 (6th month has 31 days -> 16 Oct = 31 Ashwin, 17 Oct = 1 Kartik)
    expect(gregorianToBanglaRevised(2026, 10, 16)).toMatchObject({
      year: 1433,
      month: 6,
      day: 31,
      monthNameBn: "আশ্বিন",
    });
    expect(gregorianToBanglaRevised(2026, 10, 17)).toMatchObject({
      year: 1433,
      month: 7,
      day: 1,
      monthNameBn: "কার্তিক",
    });
    // Leap year Falgun: 2024 is Gregorian leap year -> Falgun 1430 has 30 days (14 March 2024 = 30 Falgun 1430, 15 March 2024 = 1 Chaitra 1430)
    expect(gregorianToBanglaRevised(2024, 3, 14)).toMatchObject({
      year: 1430,
      month: 11,
      day: 30,
      monthNameBn: "ফাল্গুন",
    });
    expect(gregorianToBanglaRevised(2024, 3, 15)).toMatchObject({
      year: 1430,
      month: 12,
      day: 1,
      monthNameBn: "চৈত্র",
    });
    // Common year Falgun: 2025 is not leap -> Falgun 1431 has 29 days (14 March 2025 = 29 Falgun 1431, 15 March 2025 = 1 Chaitra 1431)
    expect(gregorianToBanglaRevised(2025, 3, 14)).toMatchObject({
      year: 1431,
      month: 11,
      day: 29,
      monthNameBn: "ফাল্গুন",
    });
    expect(gregorianToBanglaRevised(2025, 3, 15)).toMatchObject({
      year: 1431,
      month: 12,
      day: 1,
      monthNameBn: "চৈত্র",
    });

    const formattedBn = formatBanglaDate("2026-04-14T06:00:00Z", "beng");
    expect(formattedBn).toBe("১ বৈশাখ ১৪৩৩");
  });
});
