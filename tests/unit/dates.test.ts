import { describe, it, expect } from "vitest";
import {
  formatFieldDate,
  formatIsoDate,
  formatThaiDate,
} from "@/lib/pdf/dates";

describe("Thai Buddhist and ISO date formatting", () => {
  it("formats Buddhist Era short date in Asia/Bangkok", () => {
    const dt = new Date("2026-11-27T05:00:00Z"); // 12:00 ICT
    expect(formatThaiDate(dt)).toBe("27 พ.ย. 2569");
    expect(formatIsoDate(dt)).toBe("2026-11-27");
  });

  it("respects Asia/Bangkok timezone rollover past 17:00 UTC", () => {
    // 2026-11-26 18:30 UTC is 2026-11-27 01:30 Asia/Bangkok
    const dt = new Date("2026-11-26T18:30:00Z");
    expect(formatThaiDate(dt)).toBe("27 พ.ย. 2569");
    expect(formatIsoDate(dt)).toBe("2026-11-27");
  });

  it("switches cleanly between Thai and ISO formats per field", () => {
    const dt = new Date("2026-01-05T06:00:00Z");
    expect(formatFieldDate("th", dt)).toBe("5 ม.ค. 2569");
    expect(formatFieldDate("iso", dt)).toBe("2026-01-05");
  });
});
