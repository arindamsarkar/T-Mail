import { localeMessages, localeOptions } from "./locales.js";

export { localeOptions };

let activeLocale = "en";

/** Resolve a valid BCP 47 tag against local packs: exact, Chinese script or region, base language, English. */
export function resolveLocale(input) {
  if (typeof input !== "string" || !input.trim()) return "en";
  try {
    const canonical = Intl.getCanonicalLocales(input.trim())[0];
    if (!canonical) return "en";
    if (Object.hasOwn(localeMessages, canonical)) return canonical;
    const { language: base, script, region } = new Intl.Locale(canonical);
    if (base === "zh" && (script === "Hant" || (!script && ["TW", "HK", "MO"].includes(region)))) {
      return "zh-Hant";
    }
    return Object.hasOwn(localeMessages, base) ? base : "en";
  } catch {
    return "en";
  }
}

export function getLocale() { return activeLocale; }

export function getLocaleMeta(locale = activeLocale) {
  const resolved = resolveLocale(locale);
  return localeOptions.find((option) => option.code === resolved);
}

export function setLocale(input) {
  activeLocale = resolveLocale(input);
  if (globalThis.document?.documentElement) {
    document.documentElement.lang = activeLocale;
    document.documentElement.dir = getLocaleMeta().dir;
  }
  return activeLocale;
}

/** UI text only. Callers must render the returned string as text, never HTML. */
export function t(key, vars = {}, locale = activeLocale) {
  const lookupKey = String(key);
  const pack = localeMessages[resolveLocale(locale)];
  const hasText = (dictionary) => Object.hasOwn(dictionary, lookupKey) && typeof dictionary[lookupKey] === "string";
  const template = hasText(pack) ? pack[lookupKey] : hasText(localeMessages.en) ? localeMessages.en[lookupKey] : lookupKey;
  const values = vars !== null && (typeof vars === "object" || typeof vars === "function") ? vars : {};
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (token, name) => Object.hasOwn(values, name) ? String(values[name]) : token);
}

/** Translate declarative UI labels without inserting HTML or modifying content. */
export function applyTranslations(root = globalThis.document) {
  if (!root?.querySelectorAll) return;
  const attributes = [
    ["data-i18n", null],
    ["data-i18n-placeholder", "placeholder"],
    ["data-i18n-label", "aria-label"],
    ["data-i18n-title", "title"],
  ];
  for (const [source, target] of attributes) {
    const elements = Array.from(root.querySelectorAll(`[${source}]`));
    if (root.nodeType === 1 && root.hasAttribute?.(source)) elements.unshift(root);
    for (const element of elements) {
      const translated = t(element.getAttribute(source));
      if (target) element.setAttribute(target, translated);
      else element.textContent = translated;
    }
  }
}
