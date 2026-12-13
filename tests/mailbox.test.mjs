import test from "node:test";
import assert from "node:assert/strict";
import {
  createMailbox, selectMessages, applyMailboxAction, undoMailbox, processDueMessages,
  validateDraft, draftToMessage, replyDraft, parseRecipients, UNDO_LIMIT,
} from "../demo/mailbox.js";

const NOW = 1_000_000;
const sample = (overrides = {}) => ({
  id: "one", sender: "Maya", address: "maya@example.test",
  to: ["you@tmail.example"], subject: "नमस्ते · café 🌍",
  body: "A fictional message 👩🏽‍💻.", folder: "inbox", read: false,
  starred: true, important: true, category: "primary", ...overrides,
});
const act = (box, action, now = NOW) => applyMailboxAction(box, action, now);
const message = (box, id = "one") => box.messages.find((item) => item.id === id);
const compose = (overrides = {}) => ({
  id: "draft", to: "friend@example.test", cc: "", bcc: "",
  subject: "A small idea", body: "Hello, world! 👋🏽", ...overrides,
});
const saved = (draft = compose()) => act(createMailbox(), { type: "upsert-draft", id: draft.id, draft });

test("mailbox actions clone seed data and do not mutate input or prior snapshots", () => {
  const seed = [sample()];
  const box = createMailbox(seed);
  seed[0].subject = "external mutation";
  assert.notEqual(box.messages[0].subject, seed[0].subject);
  const before = JSON.stringify(box);
  const next = act(box, { type: "read", ids: ["one", "one"], value: true });
  assert.equal(JSON.stringify(box), before);
  assert.equal(message(next).read, true);
  assert.equal(next.messages.length, 1);
  assert.equal(undoMailbox(next, NOW).messages[0].read, false);
});

test("virtual folders and labels never expose spam or trash, even when starred", () => {
  const box = createMailbox([
    sample({ id: "inbox", labels: ["work"] }),
    sample({ id: "spam", folder: "spam", labels: ["work"] }),
    sample({ id: "trash", folder: "trash", labels: ["work"] }),
  ], { labels: [{ id: "work", name: "Work" }] });
  for (const folder of ["all", "starred", "unread", "important", "label:work"]) {
    assert.deepEqual(selectMessages(box, { folder }).map(({ id }) => id), ["inbox"], folder);
  }
  assert.deepEqual(selectMessages(box, { folder: "spam" }).map(({ id }) => id), ["spam"]);
  assert.deepEqual(selectMessages(box, { folder: "trash" }).map(({ id }) => id), ["trash"]);
});

test("search is Unicode-normalized, folder scoped, and combines category and attachment name filters", () => {
  const box = createMailbox([
    sample({ category: "purchases", attachments: [{ name: "Receipt বাংলা.pdf", size: 42, type: "application/pdf" }] }),
    sample({ id: "archived", folder: "archive" }),
  ]);
  assert.equal(selectMessages(box, { query: "cafe\u0301" }).length, 1);
  assert.equal(selectMessages(box, { query: "বাংলা", category: "purchases" }).length, 1);
  assert.equal(selectMessages(box, { query: "বাংলা", category: "updates" }).length, 0);
  assert.equal(selectMessages(box, { folder: "purchases" }).length, 1);
  assert.equal(selectMessages(box, { folder: "archive", query: "👩🏽‍💻" })[0].id, "archived");
});

test("trash restores the previous folder, including a spam-to-trash round trip", () => {
  let box = createMailbox([sample({ folder: "archive" })]);
  box = act(box, { type: "move", ids: ["one"], folder: "spam" });
  box = act(box, { type: "move", ids: ["one"], folder: "trash" });
  assert.equal(message(box).folder, "trash");
  box = act(box, { type: "restore", ids: ["one"] });
  assert.equal(message(box).folder, "spam");
  box = act(box, { type: "restore", ids: ["one"] });
  assert.equal(message(box).folder, "archive");
  assert.deepEqual(message(box).restoreTrail, []);
});

test("custom folders and independent labels are reversible, with no message loss on folder deletion", () => {
  let box = createMailbox([sample()]);
  box = act(box, { type: "create-folder", id: "folder-work", name: "কাজ 🌱" });
  box = act(box, { type: "create-label", id: "urgent", name: "Urgent" });
  box = act(box, { type: "move", ids: ["one"], folder: "folder-work" });
  box = act(box, { type: "label", ids: ["one"], labelId: "urgent", value: true });
  box = act(box, { type: "label", ids: ["one"], labelId: "urgent", value: true });
  assert.deepEqual(message(box).labels, ["urgent"]);
  assert.equal(selectMessages(box, { folder: "label:urgent" }).length, 1);
  box = act(box, { type: "delete-folder", id: "folder-work" });
  assert.equal(message(box).folder, "inbox");
  assert.equal(box.messages.length, 1);
  box = undoMailbox(box, NOW);
  assert.equal(message(box).folder, "folder-work");
  assert.equal(box.folders[0].name, "কাজ 🌱");
  box = act(box, { type: "delete-label", id: "urgent" });
  assert.deepEqual(message(box).labels, []);
});

test("folder and label names reject duplicate IDs and reserved folder identities", () => {
  const box = createMailbox();
  assert.throws(() => act(box, { type: "create-folder", id: "inbox", name: "Personal" }), { code: "invalidName" });
  const withFolder = act(box, { type: "create-folder", id: "custom", name: "cafe\u0301" });
  assert.throws(() => act(withFolder, { type: "create-folder", id: "custom2", name: "café" }), { code: "duplicateName" });
  assert.throws(() => act(withFolder, { type: "move", ids: [], folder: "missing" }), { code: "invalidFolder" });
});

test("bulk selection is idempotent and undo restores all affected messages together", () => {
  const box = createMailbox([sample(), sample({ id: "two", read: true })]);
  const next = act(box, { type: "move", ids: ["one", "two", "one", "missing"], folder: "archive" });
  assert.deepEqual(next.messages.map(({ folder }) => folder), ["archive", "archive"]);
  assert.deepEqual(undoMailbox(next, NOW).messages.map(({ folder }) => folder), ["inbox", "inbox"]);
  assert.equal(act(next, { type: "move", ids: ["one", "two"], folder: "archive" }), next);
});

test("undo history is capped and permanent erasure removes undo copies", () => {
  let box = createMailbox([sample()]);
  for (let index = 0; index < 50; index += 1) box = act(box, { type: "read", ids: ["one"], value: index % 2 === 0 });
  assert.equal(box.history.length, UNDO_LIMIT);
  assert.throws(() => act(box, { type: "delete-permanently", ids: ["one"] }), { code: "trashRequired" });
  box = act(box, { type: "move", ids: ["one"], folder: "trash" });
  box = act(box, { type: "delete-permanently", ids: ["one"] });
  assert.deepEqual(box.messages, []);
  assert.deepEqual(box.history, []);
  assert.deepEqual(undoMailbox(box, NOW).messages, []);
});

test("drafts preserve Unicode, whitespace, recipient inputs and structured formatting exactly", () => {
  const draft = compose({
    to: "  लेखन@उदाहरण.भारत  ",
    cc: "friend@example.test",
    bcc: "hidden@example.test",
    subject: "  cafe\u0301 👨‍👩‍👧‍👦  ",
    body: "\nনমস্কার\tالعربية\n  👩🏽‍💻\n",
    formatting: { marks: ["bold"], color: "blue", list: "bullet" },
  });
  const next = draftToMessage(draft, { id: "draft", now: NOW });
  assert.equal(next.subject, draft.subject);
  assert.equal(next.body, draft.body);
  assert.equal(next.recipientInput.to, draft.to);
  assert.deepEqual(next.to, ["लेखन@उदाहरण.भारत"]);
  assert.deepEqual(next.bcc, ["hidden@example.test"]);
  assert.deepEqual(next.formatting, draft.formatting);
  assert.deepEqual(next.paragraphs, [draft.body]);
});

test("attachment handling stores only metadata, never file bytes or injected object fields", () => {
  const box = saved(compose({
    attachments: [{ id: "a", name: "fictional.txt", size: 21, type: "text/plain", bytes: new Uint8Array([1, 2]), url: "https://example.test/private" }],
  }));
  assert.deepEqual(message(box, "draft").attachments, [{ id: "a", name: "fictional.txt", size: 21, type: "text/plain" }]);
});

test("recipient validation accepts Unicode shapes and distinguishes errors from review warnings", () => {
  const unicode = compose({ to: "लेखन@उदाहरण.भारत; سلام@مثال.اختبار", body: "Here is the attachment.", subject: "" });
  const validation = validateDraft(unicode);
  assert.deepEqual(validation.errors, []);
  assert.deepEqual(validation.warnings, ["subjectEmpty", "attachmentMissing"]);
  assert.deepEqual(validation.recipients.to, ["लेखन@उदाहरण.भारत", "سلام@مثال.اختبار"]);
  assert.deepEqual(parseRecipients(["a@example.test", " b@example.test ; c@example.test "]), ["a@example.test", "b@example.test", "c@example.test"]);
  assert.ok(validateDraft(compose({ to: "", cc: "", bcc: "" })).errors.includes("recipientMissing"));
  assert.ok(validateDraft(compose({ to: "a@example.test\nBcc:hidden@example.test" })).errors.includes("recipientInvalid"));
  assert.ok(validateDraft(compose({ to: "a@EXAMPLE.test", bcc: "a@example.test" })).errors.includes("recipientDuplicate"));
  assert.ok(validateDraft(compose({ to: "test@example..test" })).errors.includes("recipientInvalid"));
  assert.ok(validateDraft(compose({ to: "fake\u202e@example.test" })).errors.includes("recipientInvalid"));
  assert.deepEqual(validateDraft(compose({ to: "", bcc: "private@example.test" })).errors, []);
});

test("invalid recipients block send and schedule but never block saving a draft", () => {
  const box = saved(compose({ to: "unfinished" }));
  assert.equal(box.messages.length, 1);
  assert.throws(() => act(box, { type: "send", ids: ["draft"] }), { code: "invalidRecipients" });
  assert.throws(() => act(box, { type: "schedule", ids: ["draft"], at: NOW + 5000 }), { code: "invalidRecipients" });
  assert.equal(message(box, "draft").folder, "drafts");
});

test("simulated Send stays in Outbox for the undo window, and cancel returns the intact draft", () => {
  const draft = compose({ bcc: "hidden@example.test" });
  let box = saved(draft);
  box = act(box, { type: "send", ids: ["draft"] });
  assert.equal(message(box, "draft").folder, "outbox");
  assert.equal(message(box, "draft").pendingUntil, NOW + 10_000);
  assert.equal(processDueMessages(box, NOW + 9999), box);
  box = act(box, { type: "cancel-send", ids: ["draft"] }, NOW + 9999);
  assert.equal(message(box, "draft").folder, "drafts");
  assert.deepEqual(message(box, "draft").bcc, ["hidden@example.test"]);
  assert.equal(message(box, "draft").pendingUntil, undefined);
});

test("due simulated sends become Sent and cannot be recalled through stale undo history", () => {
  let box = act(saved(), { type: "send", ids: ["draft"] });
  box = processDueMessages(box, NOW + 10_000);
  assert.equal(message(box, "draft").folder, "sent");
  assert.equal(message(box, "draft").simulated, true);
  assert.equal(box.history.length, 0);
  assert.equal(undoMailbox(box, NOW + 11_000), box);
  assert.throws(() => act(box, { type: "cancel-send", ids: ["draft"] }, NOW + 11_000), { code: "sendWindowClosed" });
});

test("undo itself advances elapsed timers instead of reviving an expired send window", () => {
  const box = act(saved(), { type: "send", ids: ["draft"] });
  const next = undoMailbox(box, NOW + 10_000);
  assert.equal(message(next, "draft").folder, "sent");
  assert.equal(next.history.length, 0);
});

test("schedule validates future time, allows cancellation, and advances only when processed", () => {
  let box = saved();
  for (const at of [NOW, NOW - 1, NaN, Infinity, "tomorrow"]) {
    assert.throws(() => act(box, { type: "schedule", ids: ["draft"], at }), { code: "futureTimeRequired" });
  }
  box = act(box, { type: "schedule", ids: ["draft"], at: NOW + 60_000 });
  assert.equal(message(box, "draft").folder, "scheduled");
  const cancelled = act(box, { type: "cancel-schedule", ids: ["draft"] }, NOW + 1000);
  assert.equal(message(cancelled, "draft").folder, "drafts");
  assert.equal(message(cancelled, "draft").scheduledAt, undefined);
  assert.equal(message(processDueMessages(box, NOW + 60_000), "draft").folder, "sent");
  assert.equal(message(box, "draft").folder, "scheduled", "time progression never mutates the original state");
});

test("trashing an outbound schedule cancels it and restoring returns a safe draft", () => {
  let box = act(saved(), { type: "schedule", ids: ["draft"], at: NOW + 5000 });
  box = act(box, { type: "move", ids: ["draft"], folder: "trash" });
  assert.equal(message(box, "draft").scheduledAt, undefined);
  box = processDueMessages(box, NOW + 5000);
  assert.equal(message(box, "draft").folder, "trash");
  box = act(box, { type: "restore", ids: ["draft"] }, NOW + 5000);
  assert.equal(message(box, "draft").folder, "drafts");
});

test("unfinished outgoing messages cannot be archived or moved into received-mail folders", () => {
  const draft = saved();
  const outbox = act(draft, { type: "send", ids: ["draft"] });
  const scheduled = act(draft, { type: "schedule", ids: ["draft"], at: NOW + 5000 });
  for (const box of [draft, outbox, scheduled]) {
    for (const folder of ["inbox", "archive"]) {
      assert.throws(() => act(box, { type: "move", ids: ["draft"], folder }), { code: "cannotMoveDraft" });
    }
    let labelled = act(box, { type: "create-label", id: "work", name: "Work" });
    labelled = act(labelled, { type: "label", ids: ["draft"], labelId: "work", value: true });
    assert.deepEqual(message(labelled, "draft").labels, ["work"]);
    const spam = act(box, { type: "move", ids: ["draft"], folder: "spam" });
    assert.equal(message(spam, "draft").folder, "spam");
    const restored = act(spam, { type: "restore", ids: ["draft"] });
    assert.equal(message(restored, "draft").folder, "drafts");
  }
  const sent = processDueMessages(outbox, NOW + 10_000);
  assert.equal(message(act(sent, { type: "move", ids: ["draft"], folder: "archive" }, NOW + 10_000), "draft").folder, "archive");
});

test("undoing deletion after an outbound timer expires restores a draft without reactivating send", () => {
  for (const pendingAction of [
    { type: "schedule", ids: ["draft"], at: NOW + 5000 },
    { type: "send", ids: ["draft"], delayMs: 5000 },
  ]) {
    let box = act(saved(), pendingAction);
    box = act(box, { type: "move", ids: ["draft"], folder: "trash" }, NOW + 1000);
    box = undoMailbox(box, NOW + 6000);
    assert.equal(message(box, "draft").folder, "drafts", pendingAction.type);
    assert.equal(message(box, "draft").pendingUntil, undefined);
    assert.equal(message(box, "draft").scheduledAt, undefined);
    assert.equal(message(processDueMessages(box, NOW + 7000), "draft").folder, "drafts");
  }
});

test("snoozing preserves a custom destination, and deleting it safely returns mail to Inbox", () => {
  let box = createMailbox([sample({ folder: "work" })], { folders: [{ id: "work", name: "Work" }] });
  box = act(box, { type: "snooze", ids: ["one"], at: NOW + 5000 });
  assert.equal(message(box).folder, "snoozed");
  assert.equal(message(processDueMessages(box, NOW + 5000)).folder, "work");
  box = act(box, { type: "delete-folder", id: "work" });
  assert.equal(message(processDueMessages(box, NOW + 5000)).folder, "inbox");
  assert.throws(() => act(saved(), { type: "snooze", ids: ["draft"], at: NOW + 5000 }), { code: "cannotSnooze" });
});

test("autosave does not create undo steps or lose newly typed text when undoing mailbox actions", () => {
  let box = createMailbox([sample()]);
  box = act(box, { type: "move", ids: ["one"], folder: "archive" });
  const oldLength = box.history.length;
  box = act(box, { type: "upsert-draft", id: "draft", draft: compose(), history: false });
  box = act(box, { type: "upsert-draft", id: "draft", draft: compose({ body: "Latest text 🎉" }), history: false });
  assert.equal(box.history.length, oldLength);
  box = undoMailbox(box, NOW);
  assert.equal(message(box).folder, "inbox");
  assert.equal(message(box, "draft").body, "Latest text 🎉");
});

test("autosave snapshots do not retain orphan labels after undoing creation of that label", () => {
  let box = createMailbox();
  box = act(box, { type: "create-label", id: "new-label", name: "New label" });
  box = act(box, { type: "upsert-draft", id: "draft", draft: compose({ labels: ["new-label"] }), history: false });
  assert.deepEqual(message(box, "draft").labels, ["new-label"]);
  box = undoMailbox(box, NOW);
  assert.deepEqual(box.labels, []);
  assert.deepEqual(message(box, "draft").labels, []);
  assert.equal(message(box, "draft").body, "Hello, world! 👋🏽");
});

test("reply-all removes self and duplicates, and no reply/forward mode copies Bcc", () => {
  const received = sample({
    to: ["you@tmail.example", "visible@example.test"],
    cc: ["maya@example.test", "visible@example.test", "cc@example.test"],
    bcc: ["hidden@example.test"],
  });
  for (const mode of ["reply", "reply-all", "forward"]) {
    const draft = replyDraft(received, { mode });
    assert.equal(draft.bcc, "");
    assert.ok(!JSON.stringify(draft).includes("hidden@example.test"));
    assert.ok(!draft.to.includes("you@tmail.example"));
    assert.ok(!draft.cc.includes("you@tmail.example"));
  }
  const all = replyDraft(received, { mode: "reply-all" });
  assert.equal(all.to, "maya@example.test, visible@example.test");
  assert.equal(all.cc, "cc@example.test");
  assert.equal(all.subject, "Re: " + received.subject);
  assert.equal(replyDraft({ ...received, subject: all.subject }).subject, all.subject);
});

test("received-message search never indexes hidden recipients", () => {
  const box = createMailbox([
    sample({ bcc: ["secret-recipient@example.test"] }),
    sample({ id: "sent", folder: "sent", bcc: ["my-hidden-recipient@example.test"] }),
  ]);
  assert.equal(selectMessages(box, { query: "secret-recipient" }).length, 0);
  assert.equal(selectMessages(box, { folder: "sent", query: "my-hidden-recipient" }).length, 1);
});

test("replying to a sender-owned Sent message uses original visible recipients without Bcc", () => {
  const sent = sample({
    folder: "sent", address: "you@tmail.example",
    to: ["original@example.test"], cc: ["copy@example.test"], bcc: ["hidden@example.test"],
  });
  assert.equal(replyDraft(sent).to, "original@example.test");
  assert.equal(replyDraft(sent, { mode: "reply-all" }).cc, "copy@example.test");
  assert.equal(replyDraft(sent, { mode: "reply-all" }).bcc, "");
});
