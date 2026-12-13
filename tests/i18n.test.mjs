import test from "node:test";
import assert from "node:assert/strict";
import { localeMessages, localeOptions } from "../demo/locales.js";
import { resolveLocale, getLocale, getLocaleMeta, setLocale, t } from "../demo/i18n.js";

test("all shipped UI packs have the complete English key set", () => {
  const expectedCodes = ["en", "hi", "bn", "ar", "ur", "es", "fr", "zh", "zh-Hant"].sort();
  const suppliedCodes = localeOptions.map(({ code }) => code).sort();
  for (const code of expectedCodes) assert.ok(suppliedCodes.includes(code), code);
  assert.deepEqual(Object.keys(localeMessages).sort(), suppliedCodes);
  const englishKeys = Object.keys(localeMessages.en).sort();
  assert.ok(englishKeys.length > 0);
  for (const { code, name, englishName } of localeOptions) {
    assert.ok(name && englishName, code);
    assert.deepEqual(Object.keys(localeMessages[code]).sort(), englishKeys, code);
    for (const [key, value] of Object.entries(localeMessages[code])) {
      assert.equal(typeof value, "string", `${code}.${key}`);
      assert.ok(value.trim().length > 0, `${code}.${key}`);
    }
  }
});

test("supported locale tags resolve exactly, regional tags use their base language", () => {
  for (const { code } of localeOptions) assert.equal(resolveLocale(code), code);
  const regional = {
    "en-GB": "en", "HI-in": "hi", "bn-BD": "bn", "ar-EG": "ar",
    "ur-PK": "ur", "es-419": "es", "fr-CA": "fr",
  };
  for (const [tag, expected] of Object.entries(regional)) {
    assert.equal(resolveLocale(tag), expected, tag);
  }
  assert.equal(resolveLocale("  hi-IN  "), "hi");
});

test("every translated message preserves the English interpolation placeholders", () => {
  const placeholders = (value) => [...value.matchAll(/\{([A-Za-z0-9_]+)\}/g)]
    .map((match) => match[1]).sort();
  for (const [locale, pack] of Object.entries(localeMessages)) {
    for (const [key, value] of Object.entries(pack)) {
      assert.deepEqual(placeholders(value), placeholders(localeMessages.en[key]), `${locale}.${key}`);
    }
  }
});

test("unsupported or malformed locale inputs fall back to English", () => {
  for (const value of ["ja", "ta-IN", "not a locale", "__proto__", "en_US", "", null, undefined, 42, [], {}]) {
    assert.equal(resolveLocale(value), "en");
  }
});

test("Arabic and Urdu use RTL metadata and other shipped UI packs use LTR", () => {
  for (const { code } of localeOptions) {
    const metadata = getLocaleMeta(code);
    assert.equal(metadata.code, code);
    assert.equal(metadata.dir, ["ar", "ur"].includes(code) ? "rtl" : "ltr", code);
  }
});

test("selected locale changes translated UI state and unsupported inputs reset it safely", () => {
  try {
    setLocale("ar-EG");
    assert.equal(getLocale(), "ar");
    assert.equal(getLocaleMeta().dir, "rtl");
    assert.equal(t("toAddress", { address: "عنوان@example.test" }), t("toAddress", { address: "عنوان@example.test" }, "ar"));
    setLocale("not a language");
    assert.equal(getLocale(), "en");
  } finally {
    setLocale("en");
  }
});

test("interpolation preserves scripts, emoji, combining marks and literal dollar syntax", () => {
  const sample = "नमस्ते বাংলা العربية اردو 中文 日本語 தமிழ் e\u0301 👩🏽‍💻 👨‍👩‍👧‍👦 🇮🇳 $& $1 $$";
  for (const { code } of localeOptions) {
    const translated = t("toAddress", { address: sample }, code);
    assert.equal(typeof translated, "string");
    assert.ok(translated.includes(sample), code);
    assert.ok(!translated.includes("{address}"), code);
  }
  assert.equal(t("messageCount", { count: "$& $1 $$" }, "en"), "$& $1 $$ messages · demo");
});

test("translations return markup as inert text and preserve missing placeholders", () => {
  const markup = '<img src=x onerror="alert(1)"><script>unsafe()</script>';
  assert.equal(t("toAddress", { address: markup }, "en"), `To: ${markup}`);
  assert.equal(t("toAddress", {}, "en"), "To: {address}");
  assert.equal(t("toAddress", Object.create({ address: "inherited" }), "en"), "To: {address}");
});

test("unknown translation keys cannot resolve inherited object properties", () => {
  for (const key of ["missing.translation.key", "__proto__", "constructor", "toString"]) {
    assert.equal(t(key, {}, "en"), key);
  }
});

test("Chinese scripts take precedence over regions and extensions", () => {
  for (const tag of ["zh-Hant", "zh-Hant-TW", "zh-Hant-CN", " zh-tW ", "zh-HK", "zh-MO", "zh-TW-u-nu-latn"]) {
    assert.equal(resolveLocale(tag), "zh-Hant", tag);
    assert.equal(t("inbox", {}, tag), "收件匣");
  }
  for (const tag of ["zh", "zh-CN", "zh-SG", "zh-Hans", "zh-Hans-HK", "zh-Hans-TW", "zh-x-hant"]) {
    assert.equal(resolveLocale(tag), "zh", tag);
    assert.equal(t("inbox", {}, tag), "收件箱");
  }
  assert.equal(resolveLocale("zh_TW"), "en");
  assert.equal(getLocaleMeta("zh-TW").name, "繁體中文");
  assert.equal(t("emojiChoice", { emoji: "👩🏽‍💻" }, "zh-HK"), "插入 👩🏽‍💻");
});
