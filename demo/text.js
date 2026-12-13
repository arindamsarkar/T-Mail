/** Preserve fictional draft content exactly; this performs no address verification. */
export function buildDemoDraft({ recipient, subject, body }) {
  for (const value of [recipient, subject, body]) {
    if (typeof value !== "string") throw new TypeError("Draft fields must be strings.");
  }
  return { address: recipient, subject, snippet: body, paragraphs: [body] };
}

/**
 * Insert a complete emoji/text sequence without splitting an existing grapheme.
 * Selection offsets use the browser's native UTF-16 indexing. If a browser lacks
 * Intl.Segmenter, append safely instead of guessing about a grapheme boundary.
 */
export function insertTextAtSelection(text, insertion, start, end = start) {
  if (typeof text !== "string" || typeof insertion !== "string") {
    throw new TypeError("Text and insertion must be strings.");
  }
  const clamp = (value) => Math.min(text.length, Math.max(0, Number.isFinite(value) ? Math.trunc(value) : text.length));
  let from = clamp(start);
  let to = clamp(end);
  if (from > to) [from, to] = [to, from];
  if (typeof Intl.Segmenter !== "function") {
    from = to = text.length;
  } else {
    const boundaries = [0];
    for (const part of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)) {
      boundaries.push(part.index + part.segment.length);
    }
    if (from === to) {
      from = to = boundaries.find((boundary) => boundary >= from) ?? text.length;
    } else {
      from = boundaries.filter((boundary) => boundary <= from).at(-1) ?? 0;
      to = boundaries.find((boundary) => boundary >= to) ?? text.length;
    }
  }
  const result = text.slice(0, from) + insertion + text.slice(to);
  const cursor = from + insertion.length;
  return { text: result, selectionStart: cursor, selectionEnd: cursor };
}
