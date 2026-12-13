import test from "node:test";
import assert from "node:assert/strict";
import { applyMailboxAction, createMailbox, processDueMessages, undoMailbox, replyDraft } from "../demo/mailbox.js";
import { RECALL_MS, recipientReview, privateRecipients, copyStatus, replacementDraft } from "../demo/plus.js";
import { localeOptions, localeMessages } from "../demo/locales.js";
import { t } from "../demo/i18n.js";

const maya = "maya@TMail.Example", sam = "sam@example.test", alex = "alex@tmail.example";
const draft = {
  id: "demo", to: maya, cc: sam, bcc: alex, subject: "新時間 👋", body: "नमस्ते · 3 pm 👨‍👩‍👧‍👦",
  attachments: [{ name: "備註.txt", size: 3 }], formatting: { font: "serif" },
};
const saved = (data = draft) => applyMailboxAction(createMailbox(), { type: "upsert-draft", draft: data }, 0);
const act = (box, type, props = {}, now = 10_000) =>
  applyMailboxAction(box, { type, ids: ["demo"], plan: "plus", ...props }, now);
const sent = () => processDueMessages(act(saved(), "send", { externalReviewed: true }, 0), 10_000);
const states = box => box.messages[0].copies.map(copy => copy.status);

test("Free keeps ten seconds, with no Plus access retroactively or from forged draft data", () => {
  const box = saved({ ...draft, plusSend: true, copies: [], simulated: true, sentAt: 5 });
  assert.throws(() => act(box, "send", { plan: "free", delayMs: 30_000 }), { code: "plusRequired" });
  const queued = act(box, "send", { plan: "free" }, 0);
  assert.equal(queued.messages[0].pendingUntil, 10_000);
  const done = processDueMessages(queued, 10_000);
  assert.equal(done.messages[0].copies, undefined);
  assert.throws(() => act(done, "recall", { addresses: [maya] }), { code: "copyUnavailable" });
});

test("Plus hold options respect exact cancellation boundaries and preserve the original draft", () => {
  for (const delayMs of [10_000, 30_000, 60_000, 120_000]) {
    const box = act(saved(), "send", { delayMs, externalReviewed: true }, 0);
    const cancelled = act(box, "cancel-send", {}, delayMs - 1);
    assert.equal(cancelled.messages[0].body, draft.body);
    assert.equal(cancelled.messages[0].plusSend, undefined);
    assert.equal(cancelled.messages[0].folder, "drafts");
    assert.throws(() => act(box, "cancel-send", {}, delayMs), { code: "sendWindowClosed" });
  }
  for (const delayMs of [25_000, 121_000, NaN]) {
    assert.throws(() => act(saved(), "send", { delayMs, externalReviewed: true }), { code: "invalidSendDelay" });
  }
});

test("external review checks Bcc, exact domains, subdomains and case on send and schedule", () => {
  const box = saved({ ...draft, cc: "", bcc: "x@sub.tmail.example, a@EXAMPLE.TEST, b@example.test" });
  assert.deepEqual(recipientReview(box.messages[0]), {
    visible: 1, internalCount: 1, externalDomains: ["sub.tmail.example", "example.test"],
  });
  for (const type of ["send", "schedule"]) {
    assert.throws(() => act(box, type, { at: 20_000 }), { code: "externalReviewRequired" });
  }
  assert.equal(act(saved({ ...draft, cc: "" }), "send").messages[0].folder, "outbox");
});

test("one-click Bcc preserves every address, with no visible recipients or mutation", () => {
  const message = saved().messages[0];
  assert.deepEqual(privateRecipients(message, "plus"), { to: "", cc: "", bcc: [maya, sam, alex].join(", ") });
  assert.deepEqual(message.to, [maya]);
  assert.throws(() => privateRecipients(message, "free"), { code: "plusRequired" });
});

test("selective recall leaves opened and external copies unchanged and cannot be undone", () => {
  const before = sent();
  const opened = act(before, "open-copy", { addresses: [maya] });
  assert.deepEqual(states(before), ["unread", "external", "unread"]);
  assert.deepEqual(states(undoMailbox(opened, 10_001)), ["opened", "external", "unread"]);
  const recalled = act(opened, "recall", { addresses: [alex] });
  assert.deepEqual(states(recalled), ["opened", "external", "recalled"]);
  assert.equal(recalled.messages[0].folder, "sent");
  assert.equal(undoMailbox(recalled, 10_001), recalled);
  for (const type of ["recall", "open-copy"]) {
    for (const address of [sam, alex, maya]) {
      assert.throws(() => act(recalled, type, { addresses: [address] }), { code: "copyUnavailable" });
    }
  }
});

test("invalid, stale or non-member requests cannot withdraw even part of a selection", () => {
  const box = sent();
  for (const addresses of [[], [maya, sam], [maya, "missing@tmail.example"]]) {
    assert.throws(() => act(box, "recall", { addresses }), { code: "copyUnavailable" });
  }
  assert.throws(() => act(box, "recall", { addresses: [maya], plan: "free" }), { code: "plusRequired" });
  assert.throws(() => act(saved(), "recall", { addresses: [maya] }), { code: "copyUnavailable" });
  assert.deepEqual(states(box), ["unread", "external", "unread"]);
});

test("15-minute recall uses scheduled time even in a suspended tab", () => {
  const queued = act(saved(), "schedule", { at: 30_000, externalReviewed: true });
  const deadline = 30_000 + RECALL_MS;
  const eligible = act(queued, "recall", { addresses: [maya, alex] }, deadline - 1);
  assert.deepEqual(states(eligible), ["recalled", "external", "recalled"]);
  for (const now of [deadline, deadline + 1_000_000]) {
    const late = processDueMessages(queued, now).messages[0];
    assert.equal(copyStatus(late, late.copies[0], now), "expired");
    assert.throws(() => act(queued, "recall", { addresses: [maya] }, now), { code: "copyUnavailable" });
  }
});

test("replacement includes only recalled recipients, keeps Bcc hidden and never sends automatically", () => {
  const box = sent();
  assert.throws(() => replacementDraft(box.messages[0], "plus"), { code: "copyUnavailable" });
  const message = act(box, "recall", { addresses: [alex] }).messages[0];
  assert.throws(() => replacementDraft(message, "free"), { code: "plusRequired" });
  const replacement = replacementDraft(message, "plus");
  const edited = saved({ ...replacement, id: "new" }).messages[0];
  assert.deepEqual([edited.to, edited.cc, edited.bcc], [[], [], [alex]]);
  assert.equal(edited.folder, "drafts");
  assert.equal(edited.body, draft.body);
  assert.deepEqual(edited.formatting, draft.formatting);
  assert.deepEqual(edited.attachments, message.attachments);
  assert.equal(edited.copies, undefined);
  assert.ok(!JSON.stringify(replyDraft(message, { mode: "reply-all" })).includes(alex));
});

test("all packs show the actual hold duration and localized copy outcomes", () => {
  for (const { code } of localeOptions) {
    assert.ok(t("sendQueued", { count: "120" }, code).includes("120"), code);
    for (const state of ["unread", "opened", "external", "expired", "recalled"]) {
      assert.ok(localeMessages[code]["copy_" + state], code);
    }
  }
});

test("Undo never requeues a cancelled send or schedule even before the deadline", () => {
  for (const type of ["schedule", "send"]) {
    const pending = act(saved(), type, { delayMs: 120_000, at: 120_000, externalReviewed: true }, 0);
    const starred = act(pending, "star", { value: true });
    assert.equal(undoMailbox(starred, 11_000).messages[0].folder, pending.messages[0].folder);
    const cancelled = act(starred, "cancel-" + type);
    const restored = undoMailbox(undoMailbox(cancelled, 11_000), 12_000);
    assert.equal(processDueMessages(restored, 125_000).messages[0].folder, "drafts");
  }
});
