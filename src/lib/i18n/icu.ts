/**
 * Lightweight zero-dependency ICU MessageFormat evaluator supporting:
 * - Variable interpolation: {name}, {count}
 * - Plural blocks with Intl.PluralRules:
 *   {count, plural, =0 {No files} one {# file} other {# files}}
 */

export type IcuValues = Record<string, string | number>;

function findMatchingBrace(input: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < input.length; i++) {
    const ch = input[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parsePluralBranches(body: string): Map<string, string> {
  const branches = new Map<string, string>();
  let i = 0;
  const n = body.length;

  while (i < n) {
    while (i < n && /\s/.test(body[i])) i++;
    if (i >= n) break;

    const keyStart = i;
    while (i < n && !/\s|\{/.test(body[i])) i++;
    const key = body.slice(keyStart, i).trim();

    while (i < n && /\s/.test(body[i])) i++;
    if (i >= n || body[i] !== "{") break;

    const closeIdx = findMatchingBrace(body, i);
    if (closeIdx === -1) break;

    const branchText = body.slice(i + 1, closeIdx);
    if (key) branches.set(key, branchText);
    i = closeIdx + 1;
  }

  return branches;
}

export function formatIcu(
  template: string,
  values: IcuValues = {},
  locale = "en"
): string {
  let out = "";
  let i = 0;

  while (i < template.length) {
    if (template[i] !== "{") {
      out += template[i];
      i++;
      continue;
    }

    const closeIdx = findMatchingBrace(template, i);
    if (closeIdx === -1) {
      // Unbalanced brace — keep literal
      out += template.slice(i);
      break;
    }

    const expr = template.slice(i + 1, closeIdx).trim();
    const firstComma = expr.indexOf(",");

    if (firstComma === -1) {
      // Simple variable {name}
      const val = values[expr];
      out += val !== undefined && val !== null ? String(val) : `{${expr}}`;
    } else {
      const varName = expr.slice(0, firstComma).trim();
      const rest = expr.slice(firstComma + 1).trim();
      const secondComma = rest.indexOf(",");
      const formatType =
        secondComma === -1 ? rest : rest.slice(0, secondComma).trim();

      if (formatType === "plural" && secondComma !== -1) {
        const branchesStr = rest.slice(secondComma + 1);
        const branches = parsePluralBranches(branchesStr);
        const num = Number(values[varName] ?? 0);
        const exactKey = `=${num}`;
        let chosen = branches.get(exactKey);
        if (chosen === undefined) {
          let rule = "other";
          try {
            rule = new Intl.PluralRules(locale).select(num);
          } catch {
            rule = num === 1 ? "one" : "other";
          }
          chosen = branches.get(rule) ?? branches.get("other") ?? "";
        }
        const formattedNum = String(num);
        const withHash = chosen.replace(/#/g, formattedNum);
        out += formatIcu(withHash, values, locale);
      } else {
        const val = values[varName];
        out += val !== undefined && val !== null ? String(val) : `{${varName}}`;
      }
    }

    i = closeIdx + 1;
  }

  return out;
}

/**
 * Validates that every `{` in an ICU string has a matching `}` and that any
 * `plural` block contains an `other` fallback branch.
 */
export function validateIcuSyntax(template: string): string | null {
  let depth = 0;
  for (let i = 0; i < template.length; i++) {
    if (template[i] === "{") depth++;
    else if (template[i] === "}") {
      depth--;
      if (depth < 0) return "Unexpected closing brace '}'";
    }
  }
  if (depth !== 0) return "Unclosed opening brace '{'";

  let i = 0;
  while (i < template.length) {
    if (template[i] !== "{") {
      i++;
      continue;
    }
    const closeIdx = findMatchingBrace(template, i);
    const expr = template.slice(i + 1, closeIdx);
    const parts = expr.split(",");
    if (parts.length >= 3 && parts[1].trim() === "plural") {
      const body = expr.slice(
        expr.indexOf(",", expr.indexOf(",") + 1) + 1
      );
      const branches = parsePluralBranches(body);
      if (!branches.has("other")) {
        return `ICU plural for "${parts[0].trim()}" is missing required "other" branch`;
      }
    }
    i = closeIdx + 1;
  }

  return null;
}
