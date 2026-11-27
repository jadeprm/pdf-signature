import { describe, expect, it } from "vitest";
import { formatIcu, validateIcuSyntax } from "@/lib/i18n/icu";
import { DICTIONARIES, getDictionary, tMessage } from "@/lib/i18n";
import { ENABLED_LOCALES } from "@/config/site";

describe("ICU MessageFormat & dictionary completeness", () => {
  it("interpolates variables cleanly", () => {
    expect(formatIcu("Hello {name} from {brand}", { name: "Ada", brand: "Sealdee" })).toBe(
      "Hello Ada from Sealdee"
    );
  });

  it("evaluates English plurals including =0, one, and other", () => {
    const tpl = "{count, plural, =0 {No fields} one {# field} other {# fields}}";
    expect(formatIcu(tpl, { count: 0 }, "en-US")).toBe("No fields");
    expect(formatIcu(tpl, { count: 1 }, "en-US")).toBe("1 field");
    expect(formatIcu(tpl, { count: 5 }, "en-US")).toBe("5 fields");
  });

  it("evaluates Thai plurals cleanly", () => {
    const thDict = getDictionary("th");
    expect(tMessage(thDict.editor.fieldsCountIcu, { count: 0 }, "th")).toBe(
      "ยังไม่มีช่อง"
    );
    expect(tMessage(thDict.editor.fieldsCountIcu, { count: 3 }, "th")).toBe(
      "3 รายการ"
    );
  });

  it("detects invalid ICU syntax", () => {
    expect(validateIcuSyntax("Hello {name")).not.toBeNull();
    expect(validateIcuSyntax("{n, plural, one {# item}}")).not.toBeNull();
    expect(validateIcuSyntax("{n, plural, one {# item} other {# items}}")).toBeNull();
  });

  it("keeps exact key parity and valid ICU across all enabled locales", () => {
    const flatten = (obj: Record<string, unknown>, prefix = ""): string[] =>
      Object.entries(obj).flatMap(([k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === "object") {
          return flatten(v as Record<string, unknown>, key);
        }
        expect(typeof v).toBe("string");
        expect((v as string).trim().length).toBeGreaterThan(0);
        expect(validateIcuSyntax(v as string)).toBeNull();
        return [key];
      });

    const enKeys = flatten(DICTIONARIES.en as unknown as Record<string, unknown>).sort();
    for (const loc of ENABLED_LOCALES) {
      const keys = flatten(DICTIONARIES[loc] as unknown as Record<string, unknown>).sort();
      expect(keys).toEqual(enKeys);
    }
  });
});
