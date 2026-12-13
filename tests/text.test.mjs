import test from "node:test";
import assert from "node:assert/strict";
import { buildDemoDraft, insertTextAtSelection } from "../demo/text.js";

const writingSamples = [
  "नमस्ते दुनिया", "নমস্কার পৃথিবী", "مرحبا بالعالم", "السلام علیکم دنیا",
  "你好，世界", "こんにちは世界", "வணக்கம் உலகம்", "café / cafe\u0301",
  "👩🏽‍💻 👨‍👩‍👧‍👦 🇮🇳 ❤️ 👍🏾", "English + বাংলা + العربية + 日本語 🌍",
];

test("demo drafts preserve Unicode subject/body/recipient and whitespace exactly", () => {
  for (const sample of writingSamples) {
    const recipient = `  ${sample}@example.test  `;
    const subject = `  ${sample}  `;
    const body = `\n${sample}\n\n  ${sample}\t\n`;
    const draft = buildDemoDraft({ recipient, subject, body });
    assert.equal(draft.address, recipient);
    assert.equal(draft.subject, subject);
    assert.equal(draft.snippet, body);
    assert.deepEqual(draft.paragraphs, [body]);
  }
});

test("draft data remains plain text, including literal HTML and decomposed accents", () => {
  const subject = '<img src=x onerror="alert(1)"> cafe\u0301';
  const body = "<script>unsafe()</script>\n👩🏽‍💻 & < > \" '";
  const draft = buildDemoDraft({ recipient: "fictional@example.test", subject, body });
  assert.equal(draft.subject, subject);
  assert.equal(draft.paragraphs[0], body);
  assert.notEqual(draft.subject, draft.subject.normalize("NFC"));
});

test("emoji insertion preserves every surrounding script and complete emoji sequence", () => {
  const insertion = "👨‍👩‍👧‍👦 👩🏽‍💻 🇮🇳";
  for (const sample of writingSamples) {
    const result = insertTextAtSelection(sample, insertion, sample.length);
    assert.equal(result.text, sample + insertion);
    assert.equal(result.selectionStart, sample.length + insertion.length);
    assert.equal(result.selectionEnd, result.selectionStart);
  }
});

test("insertion at a caret inside a grapheme snaps after the complete grapheme", () => {
  for (const grapheme of ["👨‍👩‍👧‍👦", "👩🏽‍💻", "🇮🇳", "e\u0301", "❤️"]) {
    const text = `A${grapheme}B`;
    const result = insertTextAtSelection(text, "🌍", 2);
    assert.equal(result.text, `A${grapheme}🌍B`, grapheme);
    assert.equal(result.selectionStart, 1 + grapheme.length + "🌍".length);
    assert.equal(result.selectionEnd, result.selectionStart);
  }
});

test("selection replacement expands to whole graphemes instead of splitting them", () => {
  for (const grapheme of ["👨‍👩‍👧‍👦", "👩🏽‍💻", "🇮🇳"]) {
    const text = `A${grapheme}B`;
    const result = insertTextAtSelection(text, "⭐", 2, 3);
    assert.equal(result.text, "A⭐B", grapheme);
    assert.equal(result.selectionStart, "A⭐".length);
    assert.equal(result.selectionEnd, result.selectionStart);
  }
});

test("selection at ordinary boundaries replaces only the chosen text", () => {
  const result = insertTextAtSelection("Hello world", "🌏", 6, 11);
  assert.equal(result.text, "Hello 🌏");
  assert.equal(result.selectionStart, "Hello 🌏".length);
  assert.equal(result.selectionEnd, result.selectionStart);
});
