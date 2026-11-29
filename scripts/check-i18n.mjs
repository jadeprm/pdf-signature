#!/usr/bin/env node
/**
 * CI i18n check: verifies that every enabled locale dictionary has exact key
 * parity with the English source of truth (`en`), non-empty string values,
 * and valid ICU MessageFormat syntax.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const I18N_DIR = path.join(ROOT, "src/lib/i18n");

function loadTsDict(filePath, exportName) {
  const raw = fs.readFileSync(filePath, "utf8");
  // Strip TypeScript import/type syntax so Node can evaluate the plain object literal cleanly.
  const js = raw
    .replace(/^import\s+[\s\S]*?;\s*$/gm, "")
    .replace(new RegExp(`export\\s+const\\s+${exportName}\\s*:\\s*Dictionary\\s*=`), `const ${exportName} =`)
    .concat(`\nmodule.exports = ${exportName};`);
  const mod = { exports: {} };
  vm.runInNewContext(js, { module: mod, exports: mod.exports });
  return mod.exports;
}

function flattenKeys(obj, prefix = "", out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      flattenKeys(v, key, out);
    } else {
      out.set(key, v);
    }
  }
  return out;
}

function validateIcu(template) {
  let depth = 0;
  for (const ch of template) {
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth < 0) return "Unexpected closing brace '}'";
    }
  }
  if (depth !== 0) return "Unclosed opening brace '{'";
  if (/\{\s*\w+\s*,\s*plural\s*,/.test(template) && !/\bother\s*\{/.test(template)) {
    return "Plural expression missing required 'other' branch";
  }
  return null;
}

// Parse DICTIONARY_LOCALES (or legacy ENABLED_LOCALES) from src/config/site.ts
const siteSrc = fs.readFileSync(path.join(ROOT, "src/config/site.ts"), "utf8");
const m =
  siteSrc.match(/DICTIONARY_LOCALES\s*=\s*\[([^\]]+)\]/) ||
  siteSrc.match(/ENABLED_LOCALES\s*=\s*\[([^\]]+)\]/);
if (!m) {
  console.error("Failed to read DICTIONARY_LOCALES from src/config/site.ts");
  process.exit(1);
}
const locales = [...m[1].matchAll(/["']([^"']+)["']/g)].map((x) => x[1]);

if (!locales.includes("en")) {
  console.error("English ('en') must be in ENABLED_LOCALES as source of truth");
  process.exit(1);
}

const enDict = loadTsDict(path.join(I18N_DIR, "en.ts"), "en");
const enMap = flattenKeys(enDict);

let errors = 0;

for (const [key, val] of enMap.entries()) {
  if (typeof val !== "string" || val.trim().length === 0) {
    console.error(`[en] Empty or non-string value for key: ${key}`);
    errors++;
  } else {
    const icuErr = validateIcu(val);
    if (icuErr) {
      console.error(`[en] Invalid ICU syntax at "${key}": ${icuErr}`);
      errors++;
    }
  }
}

for (const locale of locales) {
  if (locale === "en") continue;
  const dictPath = path.join(I18N_DIR, `${locale}.ts`);
  if (!fs.existsSync(dictPath)) {
    console.error(`[${locale}] Missing dictionary file: ${dictPath}`);
    errors++;
    continue;
  }
  const exportName = locale.replace(/[^a-zA-Z0-9_]/g, "_");
  const dict = loadTsDict(dictPath, exportName);
  const map = flattenKeys(dict);

  for (const key of enMap.keys()) {
    if (!map.has(key)) {
      console.error(`[${locale}] Missing key: ${key}`);
      errors++;
    } else {
      const val = map.get(key);
      if (typeof val !== "string" || val.trim().length === 0) {
        console.error(`[${locale}] Empty or non-string value for key: ${key}`);
        errors++;
      } else {
        const icuErr = validateIcu(val);
        if (icuErr) {
          console.error(`[${locale}] Invalid ICU syntax at "${key}": ${icuErr}`);
          errors++;
        }
      }
    }
  }

  for (const key of map.keys()) {
    if (!enMap.has(key)) {
      console.error(`[${locale}] Extra key not in 'en': ${key}`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`\ni18n check failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `i18n check passed: ${locales.length} locale(s) [${locales.join(", ")}], ${enMap.size} keys verified.`
);
